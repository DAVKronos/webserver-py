from datetime import date as Date
from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from .base import TimestampModel


class Folder(SQLModel, table=True):
    __tablename__ = "document_folders"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    parent_folder_id: Optional[int] = Field(default=None, foreign_key="document_folders.id")

    # relationship to Document
    documents: List["Document"] = Relationship(back_populates="folder")


class FolderCreate(SQLModel):
    name: str
    folder_id: Optional[int] = None


class Document(TimestampModel, table=True):
    __tablename__ = "documents"

    id: Optional[int] = Field(default=None, primary_key=True)

    name: Optional[str] = None
    date: Optional[Date] = None
    is_public: Optional[bool] = None
    file_id: Optional[int] = Field(default=None, foreign_key="files.id")
    folder_id: Optional[int] = Field(default=None, foreign_key="document_folders.id")

    # relationships
    file: Optional["File"] = Relationship(
        back_populates="documents",
        sa_relationship_kwargs={"lazy": "selectin"}
    )
    folder: Optional["Folder"] = Relationship(back_populates="documents")


class DocumentResponse(SQLModel):
    id: int
    name: Optional[str] = None
    date: Optional[Date] = None
    public: Optional[bool] = None
    file_id: Optional[int] = None
    folder_id: Optional[int] = None
    path: str
    file_name: str
    content_type: str
    file_size: Optional[int] = None