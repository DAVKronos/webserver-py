from fastapi import APIRouter, HTTPException, Depends, status, Form, UploadFile, File
from io import BytesIO
from pathlib import Path
from sqlalchemy.exc import IntegrityError
from sqlalchemy.sql import extract
from sqlmodel import select, or_, func
from ..dependencies import Database
from datetime import date
from typing import Annotated, Optional
from pathlib import Path
from ..models.user import *
from ..models.committees import *
from ..authentication import get_current_user, hash_password
from ..time_utils import now
from ..permissions import *
from ..file_utils import delete_file_from_disk, store_file
from ..image_utils import compress_image
from ..set_password import send_set_password_mail, unusable_password_hash
from ..user_service import DUMMY_USER_ID, delete_user as delete_user_account
import json

# All user endpoints need authentication
router = APIRouter(
    prefix="/users",
    dependencies=[Depends(get_current_user)]
)

AVATAR_DIR = Path("static/avatars")
AVATAR_DIR.mkdir(parents=True, exist_ok=True)

DISCOVERABLE_USER_TYPE_IDS = {1, 2, 6}


def _is_discoverable_user(user: User) -> bool:
    return user.user_type_id in DISCOVERABLE_USER_TYPE_IDS


def _filter_discoverable_users(query):
    return query.where(User.user_type_id.in_(DISCOVERABLE_USER_TYPE_IDS))


async def _ensure_email_available(
    database: Database, email: str, exclude_user_id: Optional[int] = None
) -> None:
    """Reject duplicate emails case-insensitively before hitting DB constraints."""
    normalized = email.strip().lower()
    query = select(User.id).where(func.lower(func.trim(User.email)) == normalized)
    if exclude_user_id is not None:
        query = query.where(User.id != exclude_user_id)
    if (await database.exec(query)).first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email address already exists.",
        )


async def _save_user(database: Database, user: User) -> None:
    database.add(user)
    try:
        await database.commit()
    except IntegrityError:
        await database.rollback()
        await _ensure_email_available(database, user.email, exclude_user_id=user.id)
        raise
    await database.refresh(user)


@router.get("")
async def get_all(database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    query = select(User) \
        .order_by(User.name.asc())
    if not user_can(user_context.permissions, VIEW_EXTENDED, "User"):
        query = _filter_discoverable_users(query)
    users = (await database.exec(query)).all()

    users_response = []
    for user in users:
        if user_can(user_context.permissions, VIEW_EXTENDED, "User", user):
            users_response.append(UserExtendedResponse.model_validate(user))
        else:
            users_response.append(UserBasicResponse.model_validate(user))

    return users_response

@router.get("/birthdays", response_model=list[UserBasicResponse])
async def get_birthdays(database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    today = date.today()
    next_month = (today.month % 12) + 1
    query = select(User).where(
        User.user_type_id != 9,
        User.birthdate.is_not(None),
        or_(
            (extract("month", User.birthdate) == today.month) & (extract("day", User.birthdate) >= today.day),
            (extract("month", User.birthdate) == next_month) & (extract("day", User.birthdate) <= today.day)
        )
    ).order_by(
        extract("month", User.birthdate),
        extract("day", User.birthdate)
    )
    if not user_can(user_context.permissions, VIEW_EXTENDED, "User"):
        query = _filter_discoverable_users(query)
    users = await database.exec(query)
    birthdays = users.all()
    return sorted(
        birthdays,
        key=lambda user: (
            (user.birthdate.month - today.month) % 12,
            user.birthdate.day
        )
    )

@router.get("/{id}")
async def get_one(id: int, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    user = await database.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user_can(user_context.permissions, VIEW_EXTENDED, "User", user):
        return UserExtendedResponse.model_validate(user)
    if user_can(user_context.permissions, EDIT, "User", user):
        return UserExtendedResponse.model_validate(user)
    if user_can(user_context.permissions, VIEW, "User", user) or _is_discoverable_user(user):
        return UserBasicResponse.model_validate(user)

    raise HTTPException(status_code=404, detail="User not found")


@router.delete("/{id}")
async def delete_user(id: int, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    if id == DUMMY_USER_ID:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The dummy user cannot be deleted.",
        )

    user = await database.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user_can(user_context.permissions, DELETE, "User", user):
        raise HTTPException(status.HTTP_403_FORBIDDEN)

    if not await delete_user_account(database, id):
        raise HTTPException(status_code=404, detail="User not found")

@router.patch("/{id}", response_model=UserExtendedResponse)
async def update_user(
    id: int,
    database: Database,
    data: UserUpdate,
    user_context: Annotated[UserContext, Depends(get_current_user)]
):
    user = await database.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user_can(user_context.permissions, EDIT, "User", user):
        raise HTTPException(status.HTTP_403_FORBIDDEN)

    user_dict = data.model_dump(exclude_unset=True)
    restricted_fields = {"joined_in", "user_type_id"}
    if restricted_fields.intersection(user_dict) and not user_can(
        user_context.permissions, EDIT_EXTENDED, "User", user
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN)

    if "email" in user_dict:
        await _ensure_email_available(database, user_dict["email"], exclude_user_id=id)

    user.sqlmodel_update(user_dict)
    user.updated_at = now()

    await _save_user(database, user)
    return user

# TODO: Remove old avatar if present
@router.post("/{id}/avatar", response_model=UserExtendedResponse)
async def upload_user_avatar(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
    avatar: UploadFile = File(...),
):
    user = await database.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user_can(user_context.permissions, EDIT, "User", user):
        raise HTTPException(status.HTTP_403_FORBIDDEN)

    try:
        compressed, extension, content_type = compress_image(await avatar.read())
        filename = Path(avatar.filename or "avatar").stem
        avatar.filename = f"{filename}.{extension}"
        avatar.file = BytesIO(compressed)

        old_file = user.avatar_file
        db_file = await store_file(database, avatar, AVATAR_DIR, content_type=content_type)
        user.avatar_file_id = db_file.id
        user.updated_at = now()

        database.add(user)
        await database.commit()

        if old_file is not None and old_file.id != db_file.id:
            await database.delete(old_file)
            await database.commit()
            delete_file_from_disk(old_file)

        await database.refresh(user)
        return user
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as e:
        print(f"Avatar upload failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload avatar")

@router.post("", response_model=UserCreateResponse)
async def create_user(data: UserCreate, database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    """Without a password the account can't be logged into yet, and the user gets an email
    with a link to set their password (POST /users/{id}/send-password-email sends it again)."""
    if not user_can(user_context.permissions, CREATE, "User"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions.")

    await _ensure_email_available(database, data.email)

    t = now()

    password_hash = unusable_password_hash()
    user = User.model_validate(data, update={'created_at': t, 'updated_at': t, 'password': password_hash})

    await _save_user(database, user)

    response = UserCreateResponse.model_validate(user)
    response.invite_email = await send_set_password_mail(user, "invite")
    return response

@router.post("/{id}/send-password-email")
async def send_password_email(id: int, database: Database, 
                              user_context: Annotated[UserContext, Depends(get_current_user)]):
    """(Re)send the email with a link to set a password, e.g. when the first one expired."""
    user = await database.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not (user_can(user_context.permissions, EDIT_EXTENDED, "User", user)
            or user_can(user_context.permissions, CREATE, "User")):
        raise HTTPException(status.HTTP_403_FORBIDDEN)

    result = await send_set_password_mail(user, "invite")
    if result == "failed":
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail="The email could not be sent.")
    return {"detail": "Email sent.", "email": result}

@router.get("/{id}/committees", response_model=list[CommitteePublicResponse])
async def get_committees(id: int, database: Database):
    query = (
        select(Committee)
        .join(CommitteeMember)
        .where(CommitteeMember.user_id == id)
    )
    
    results = await database.exec(query)
    return results.all()