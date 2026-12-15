from typing import Annotated, Optional
from datetime import datetime
from pathlib import Path
from io import BytesIO
from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from sqlmodel import select
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from pydantic import  ValidationError
from ..dependencies import Database
from ..authentication import *
from ..models.news_item import *
from ..models.user import *
from ..file_utils import delete_file_from_disk, store_file
from ..image_utils import compress_image
from ..time_utils import now
from ..permissions import *

router = APIRouter(prefix="/newsitems")
NEWSITEM_DIR = Path("static/newsitems")
NEWSITEM_DIR.mkdir(parents=True, exist_ok=True)

def _newsitems_with_comment_count():
    comment_count = (
        select(func.count(NewsComment.id))
        .where(NewsComment.newsitem_id == NewsItem.id)
        .correlate(NewsItem)
        .scalar_subquery()
    )
    return select(NewsItem, comment_count.label("comment_count"))

@router.get("")
async def index(database: Database, user_context: Annotated[Optional[UserContext], Depends(get_optional_user)]):
    query = _newsitems_with_comment_count() \
        .where(NewsItem.approved == True) \
        .order_by(NewsItem.created_at.desc())
    newsitems = (await database.exec(query)).all()

    if not user_context or not user_can(user_context.permissions, VIEW_EXTENDED, "NewsItem"):
        return [
            NewsItemPublicResponse.model_validate(item, update={"comment_count": comment_count})
            for item, comment_count in newsitems
        ]
    return [
        NewsItemExtendedResponse.model_validate(item, update={"comment_count": comment_count})
        for item, comment_count in newsitems
    ]


@router.get("/latest")
async def get_latest_newsitems(database: Database, user_context: Annotated[Optional[UserContext], Depends(get_optional_user)]):
    query = _newsitems_with_comment_count() \
        .where(NewsItem.approved == True) \
        .order_by(NewsItem.created_at.desc()) \
        .limit(4)
    newsitems = (await database.exec(query)).all()

    if not user_context or not user_can(user_context.permissions, VIEW_EXTENDED, "NewsItem"):
        return [
            NewsItemPublicResponse.model_validate(item, update={"comment_count": comment_count})
            for item, comment_count in newsitems
        ]
    return [
        NewsItemExtendedResponse.model_validate(item, update={"comment_count": comment_count})
        for item, comment_count in newsitems
    ]


@router.get("/unapproved")
async def index_unapproved(database: Database, user_context: Annotated[Optional[UserContext], Depends(get_optional_user)]):
    query = select(NewsItem) \
        .where(NewsItem.approved == False) \
        .order_by(NewsItem.created_at.desc())
    newsitems = (await database.exec(query)).all()

    if not user_context or not user_can(user_context.permissions, VIEW_EXTENDED, "NewsItem"):
        return [NewsItemPublicResponse.model_validate(item) for item in newsitems]
    return [NewsItemExtendedResponse.model_validate(item) for item in newsitems]

@router.get("/unapproved/{id}")
async def get_unapproved_newsitem(id: int, database: Database, user_context: Annotated[Optional[UserContext], Depends(get_optional_user)]):
    query = select(NewsItem) \
        .where(NewsItem.approved == False) \
        .where(NewsItem.id == id)
    newsitem = (await database.exec(query)).first()

    if not user_context or not user_can(user_context.permissions, VIEW_EXTENDED, "NewsItem"):
        return NewsItemPublicResponse.model_validate(newsitem)
    return NewsItemExtendedResponse.model_validate(newsitem)

@router.get("/{id}")
async def get_newsitem(id: int, database: Database, user_context: Annotated[Optional[UserContext], Depends(get_optional_user)]):
    query = _newsitems_with_comment_count() \
        .options(selectinload(NewsItem.creator)) \
        .where(NewsItem.id == id)

    result = (await database.exec(query)).first()
    if result is None:
        raise HTTPException(status_code=404, detail="NewsItem not found")
    newsitem, comment_count = result

    if not user_context or not user_can(user_context.permissions, VIEW_EXTENDED, "NewsItem"):
        return NewsItemPublicResponse.model_validate(newsitem, update={"comment_count": comment_count})
    return NewsItemExtendedResponse.model_validate(newsitem, update={"comment_count": comment_count})


@router.post("", response_model=NewsItemExtendedResponse)
async def create_newsitem(data: NewsItemCreate, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    if not user_can(user_context.permissions, CREATE, "NewsItem"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    
    t = now()
    newsitem = NewsItem.model_validate(data, update={'created_at': t, 'updated_at': t, 'creator_id': user_context.user.id })
    
    database.add(newsitem)
    await database.commit()
    await database.refresh(newsitem)
    newsitem.creator = user_context.user
     
    return newsitem

@router.patch("/{id}", response_model=NewsItemExtendedResponse)
async def update_newsitem(id: int, data: NewsItemUpdate, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):

    newsitem = await database.get(NewsItem, id)
    if not newsitem:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsItem not found")
    if not user_can(user_context.permissions, EDIT, "NewsItem", newsitem):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    
    newsitem_dict = data.model_dump(exclude_unset=True)
    newsitem.sqlmodel_update(newsitem_dict, update = {'updated_at': now()})
    database.add(newsitem)
    await database.commit()
    await database.refresh(newsitem)
    return newsitem

@router.delete("/{id}")
async def delete_newsitem(id: int, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    newsitem = await database.get(NewsItem, id)

    if not newsitem:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsItem not found")
    if not user_can(user_context.permissions, CREATE, "NewsItem", newsitem):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    await database.delete(newsitem)
    await database.commit()

@router.put("/{id}/photo", response_model=NewsItemExtendedResponse)
async def insert_photo(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
    photo: UploadFile = File(...),
):
    newsitem = await database.get(NewsItem, id)
    if not newsitem:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsItem not found")
    if not user_can(user_context.permissions, EDIT, "NewsItem", newsitem):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    try:
        compressed, extension, content_type = compress_image(await photo.read())
        filename = Path(photo.filename or "photo").stem
        photo.filename = f"{filename}.{extension}"
        photo.file = BytesIO(compressed)

        old_file = newsitem.photo_file
        db_file = await store_file(database, photo, NEWSITEM_DIR, content_type=content_type)
        newsitem.photo_file = db_file
        newsitem.updated_at = now()

        database.add(newsitem)
        await database.commit()

        if old_file is not None and old_file.id != db_file.id:
            await database.delete(old_file)
            await database.commit()
            delete_file_from_disk(old_file)

        await database.refresh(newsitem)
        return newsitem
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/{id}/photo", response_model=NewsItemExtendedResponse)
async def delete_photo(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    newsitem = await database.get(NewsItem, id)
    if not newsitem:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsItem not found")
    if not user_can(user_context.permissions, EDIT, "NewsItem", newsitem):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    old_file = newsitem.photo_file
    newsitem.photo_file = None
    newsitem.updated_at = now()

    database.add(newsitem)
    await database.commit()

    if old_file is not None:
        await database.delete(old_file)
        await database.commit()
        delete_file_from_disk(old_file)

    await database.refresh(newsitem)
    return newsitem

@router.get("/{id}/comments", response_model=list[NewsCommentResponse])
async def get(id: int, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    if not user_can(user_context.permissions, VIEW, "Comment"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    
    query = select(NewsComment) \
        .where(
            NewsComment.newsitem_id == id
        ) \
        .order_by(NewsComment.created_at.desc())
    
    comments = await database.exec(query)
    return comments.all()

@router.post("/{id}/comments", response_model=NewsCommentResponse)
async def create_comment(data: NewsCommentCreate, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    if not user_can(user_context.permissions, CREATE, "Comment"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    
    t = now()
    comment = NewsComment.model_validate(data, update={'created_at': t, 'updated_at': t, 'user_id': user_context.user.id })
    database.add(comment)
    await database.commit()
    await database.refresh(comment)

    return comment


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(comment_id: int, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    comment:NewsComment | None = await database.get(NewsComment, comment_id)

    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsComment not found")
    if not user_can(user_context.permissions, DELETE, "Comment", comment):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")
    
    await database.delete(comment)
    await database.commit()
    return

@router.post("/{id}/approve", response_model=NewsItemExtendedResponse)
async def approve_newsitem(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)]
):
    newsitem = await database.get(NewsItem, id)

    if not newsitem:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="NewsItem not found")

    if not user_can(user_context.permissions, EDIT, "NewsItem", newsitem):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    newsitem.approved = True
    newsitem.approved_by = user_context.user.id
    newsitem.updated_at = now()

    database.add(newsitem)
    await database.commit()
    await database.refresh(newsitem)

    return newsitem