from datetime import datetime
import re
from typing import Optional, List, TYPE_CHECKING
from pydantic import field_validator
from sqlmodel import Field, Relationship, SQLModel
from .base import TimestampModel

# Put all model imports outside the if statement
from .user import UserBasicResponse

if TYPE_CHECKING:
    # Put all scheme (table) import in the if statement
    from .user import User


class MailingListBase(TimestampModel):
    name: str
    description: Optional[str] = None
    local_part: Optional[str] = None


class MailingList(MailingListBase, table=True):
    __tablename__ = "mailing_lists"

    id: Optional[int] = Field(default=None, primary_key=True)

    # Relationships
    members: List["User"] = Relationship(
        sa_relationship_kwargs={
            "secondary": "mailing_list_members",
            "lazy": "selectin",
            "viewonly": True,
        }
    )
    memberships: List["MailingListMember"] = Relationship(
        back_populates="mailing_list",
        cascade_delete=True,
        sa_relationship_kwargs={"lazy": "selectin"},
    )
    email_memberships: List["MailingListEmail"] = Relationship(
        back_populates="mailing_list",
        cascade_delete=True,
        sa_relationship_kwargs={"lazy": "selectin"},
    )


class MailingListResponse(MailingListBase):
    id: int
    members: List["UserBasicResponse"] = Field(default_factory=list)
    memberships: List["MailingListMemberResponse"] = Field(default_factory=list)
    emails: List["MailingListEmailResponse"] = Field(default_factory=list)


class MailingListUpdate(SQLModel):
    name: Optional[str] = None
    description: Optional[str] = None
    local_part: Optional[str] = None


class MailingListCreate(SQLModel):
    name: str
    description: Optional[str] = None
    local_part: Optional[str] = None

 
###############################################################

class MailingListMemberBase(TimestampModel):
    user_id: int = Field(foreign_key="users.id")
    mailing_list_id: int = Field(foreign_key="mailing_lists.id")


class MailingListMember(MailingListMemberBase, table=True):
    __tablename__ = "mailing_list_members"

    id: Optional[int] = Field(default=None, primary_key=True)

    # Relationships
    user: "User" = Relationship(sa_relationship_kwargs={'lazy': 'selectin'})
    mailing_list: "MailingList" = Relationship(back_populates="memberships")


class MailingListMemberResponse(MailingListMemberBase):
    id: int
    user: UserBasicResponse


class MailingListMemberCreate(SQLModel):
    user_id: int


class MailingListEmail(TimestampModel, table=True):
    __tablename__ = "mailing_list_emails"

    id: Optional[int] = Field(default=None, primary_key=True)
    mailing_list_id: int = Field(
        foreign_key="mailing_lists.id",
        ondelete="CASCADE"
    )
    email: str = Field(min_length=3, max_length=320)

    mailing_list: MailingList = Relationship(back_populates="email_memberships")


class MailingListEmailResponse(SQLModel):
    id: int
    mailing_list_id: int
    email: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class MailingListEmailCreate(SQLModel):
    email: str = Field(min_length=3, max_length=320)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized_email = value.strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized_email):
            raise ValueError("A valid email address is required")
        return normalized_email