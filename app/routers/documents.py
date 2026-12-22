from datetime import date as Date
from pathlib import Path, PurePosixPath
from typing import Annotated, Optional
from fastapi import APIRouter, Body, Depends, File as UploadFileField, Form, HTTPException, UploadFile, status
from sqlalchemy import delete
from sqlalchemy.orm import selectinload
from sqlmodel import select

from ..authentication import get_current_user
from ..dependencies import Database
from ..models.documents import Folder, FolderCreate, Document, DocumentResponse
from ..models.announcement import Announcement
from ..file_utils import delete_file_from_disk, store_file
from ..models.files import File
from ..models.news_item import NewsItem
from ..models.photos import Photo
from ..models.user import User
from ..permissions import CREATE, DELETE, EDIT, UserContext, user_can
from ..time_utils import now

router = APIRouter()
DOCUMENT_DIR = Path("static/documents")


def _document_response(document: Document) -> DocumentResponse:
    if not document.file:
        raise HTTPException(status_code=404, detail="Document file not found")

    file = document.file
    return DocumentResponse(
        id=document.id,
        name=document.name,
        date=document.date,
        public=document.is_public,
        file_id=document.file_id,
        folder_id=document.folder_id,
        path=file.path,
        file_name=PurePosixPath(file.path.replace("\\", "/")).name,
        content_type=file.content_type or "application/octet-stream",
        file_size=file.file_size,
    )

# -------------------------
# FOLDERS
# -------------------------

@router.get("/folders", response_model=list[Folder])
async def get_all_folders(database: Database):
    query = select(Folder).order_by(Folder.name.desc())
    result = await database.exec(query)
    return result.all()


@router.post("/folders", response_model=Folder, status_code=status.HTTP_201_CREATED)
async def create_folder(
    folder: Annotated[FolderCreate, Body(embed=True)],
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, CREATE, "File"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    if folder.folder_id is not None and not await database.get(Folder, folder.folder_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Parent folder not found")

    new_folder = Folder(name=folder.name, parent_folder_id=folder.folder_id)
    database.add(new_folder)
    await database.commit()
    await database.refresh(new_folder)
    return new_folder


@router.get("/folders/{id}", response_model=Folder)
async def get_one_folder(id: int, database: Database):
    folder = await database.get(Folder, id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    return folder


@router.delete("/folders/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_folder(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, DELETE, "File"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    folder = await database.get(Folder, id)
    if not folder:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Folder not found")

    folders = (await database.exec(select(Folder))).all()
    children_by_parent: dict[int, list[Folder]] = {}
    for child in folders:
        if child.parent_folder_id is not None:
            children_by_parent.setdefault(child.parent_folder_id, []).append(child)

    folder_ids = []
    pending = [folder]
    while pending:
        current = pending.pop()
        if current.id is None or current.id in folder_ids:
            continue
        folder_ids.append(current.id)
        pending.extend(children_by_parent.get(current.id, []))

    query = (
        select(Document)
        .where(Document.folder_id.in_(folder_ids))
        .options(selectinload(Document.file))
    )
    documents = (await database.exec(query)).all()
    files_by_id: dict[int, File] = {}

    for document in documents:
        if document.file and document.file.id is not None:
            files_by_id[document.file.id] = document.file
        await database.delete(document)

    await database.flush()
    file_ids = list(files_by_id)
    externally_referenced_file_ids = set()
    if file_ids:
        reference_queries = (
            select(Document.file_id).where(Document.file_id.in_(file_ids)),
            select(Announcement.photo_file_id).where(Announcement.photo_file_id.in_(file_ids)),
            select(NewsItem.photo_file_id).where(NewsItem.photo_file_id.in_(file_ids)),
            select(Photo.file_id).where(Photo.file_id.in_(file_ids)),
            select(Photo.thumbnail_file_id).where(Photo.thumbnail_file_id.in_(file_ids)),
            select(User.avatar_file_id).where(User.avatar_file_id.in_(file_ids)),
        )
        for reference_query in reference_queries:
            externally_referenced_file_ids.update(
                (await database.exec(reference_query)).all()
            )

    files_to_delete = {
        file_id: db_file
        for file_id, db_file in files_by_id.items()
        if file_id not in externally_referenced_file_ids
    }

    for db_file in files_to_delete.values():
        await database.delete(db_file)

    await database.flush()
    for folder_id in reversed(folder_ids):
        await database.exec(delete(Folder).where(Folder.id == folder_id))

    await database.commit()

    for db_file in files_to_delete.values():
        delete_file_from_disk(db_file)

    return None


@router.get("/folders/{id}/folders", response_model=list[Folder])
async def get_subfolders(id: int, database: Database):
    query = select(Folder).where(Folder.parent_folder_id == id)
    result = await database.exec(query)
    return result.all()


# -------------------------
# FILES 
# -------------------------

@router.get("/documents", response_model=list[DocumentResponse])
async def get_all_documents(database: Database):
    query = select(Document).options(selectinload(Document.file)).order_by(Document.date.desc())
    result = await database.exec(query)
    return [_document_response(document) for document in result.all()]


@router.post("/documents", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def create_document(
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
    name: str = Form(..., alias="document[name]"),
    document_date: Date = Form(..., alias="document[date]"),
    is_public: bool = Form(..., alias="document[public]"),
    folder_id: int = Form(..., alias="document[folder_id]"),
    uploaded_file: UploadFile = UploadFileField(..., alias="document[file]"),
):
    if not user_can(user_context.permissions, CREATE, "File"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    folder = await database.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Folder not found")

    stored_file = await store_file(database, uploaded_file, DOCUMENT_DIR)
    timestamp = now()
    document = Document(
        name=name,
        date=document_date,
        is_public=is_public,
        file_id=stored_file.id,
        folder_id=folder_id,
        created_at=timestamp,
        updated_at=timestamp,
    )
    database.add(document)
    await database.commit()
    await database.refresh(document)
    document.file = stored_file
    return _document_response(document)


@router.get("/documents/{id}", response_model=DocumentResponse)
async def get_document_by_id(id: int, database: Database):
    query = select(Document).where(Document.id == id).options(selectinload(Document.file))
    result = await database.exec(query)
    document = result.first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return _document_response(document)


@router.put("/documents/{id}", response_model=DocumentResponse)
async def update_document(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
    name: Optional[str] = Form(None, alias="document[name]"),
    is_public: Optional[bool] = Form(None, alias="document[public]"),
    folder_id: Optional[int] = Form(None, alias="document[folder_id]"),
):
    query = select(Document).where(Document.id == id).options(selectinload(Document.file))
    result = await database.exec(query)
    document = result.first()

    if not document:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document not found")
    if not document.file:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document file not found")
    if not user_can(user_context.permissions, EDIT, "File", document.file):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    if folder_id is not None:
        folder = await database.get(Folder, folder_id)
        if not folder:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Folder not found")
        document.folder_id = folder_id

    if name is not None:
        document.name = name
    if is_public is not None:
        document.is_public = is_public

    document.updated_at = now()
    await database.commit()
    return _document_response(document)


# ✅ GET FILES BY FOLDER (via Document link table)
@router.get("/folders/{id}/documents", response_model=list[DocumentResponse])
async def get_files_by_folder(id: int, database: Database):
    query = (
        select(Document)
        .where(Document.folder_id == id)
        .options(selectinload(Document.file))
        .order_by(Document.date.desc())
    )

    result = await database.exec(query)
    return [_document_response(document) for document in result.all()]