from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from sqlmodel import select

from ..authentication import get_current_user
from ..dependencies import Database
from ..models.mailinglists import (
    MailingList,
    MailingListCreate,
    MailingListEmail,
    MailingListEmailCreate,
    MailingListEmailResponse,
    MailingListMember,
    MailingListMemberCreate,
    MailingListMemberResponse,
    MailingListResponse,
    MailingListUpdate,
)
from ..models.user import User, UserBasicResponse
from ..permissions import CREATE, DELETE, EDIT, VIEW, UserContext, user_can
from ..time_utils import now

router = APIRouter(prefix="/mailinglists")


def _serialize_mailing_list(mailing_list: MailingList) -> MailingListResponse:
    response = MailingListResponse.model_validate(mailing_list)
    response.emails = [
        MailingListEmailResponse.model_validate(email)
        for email in mailing_list.email_memberships
    ]
    return response


async def _mailing_list_response(database: Database, mailing_list_id: int) -> MailingListResponse:
    query = (
        select(MailingList)
        .where(MailingList.id == mailing_list_id)
        .options(
            selectinload(MailingList.members),
            selectinload(MailingList.memberships).selectinload(MailingListMember.user),
            selectinload(MailingList.email_memberships),
        )
    )
    mailing_list = (await database.exec(query)).first()
    if mailing_list is None:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    return _serialize_mailing_list(mailing_list)


@router.get("", response_model=list[MailingListResponse])
async def get_lists(
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, VIEW, "MailingList"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    query = (
        select(MailingList)
        .options(
            selectinload(MailingList.members),
            selectinload(MailingList.memberships).selectinload(MailingListMember.user),
            selectinload(MailingList.email_memberships),
        )
    )
    mailing_lists = (await database.exec(query)).all()
    return [_serialize_mailing_list(mlist) for mlist in mailing_lists]


@router.get("/{id}", response_model=MailingListResponse)
async def get_list(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, VIEW, "MailingList"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    return await _mailing_list_response(database, id)


@router.post("", response_model=MailingListResponse)
async def create_list(
    data: MailingListCreate,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, CREATE, "MailingList"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    created_at = now()
    mailing_list = MailingList.model_validate(
        data,
        update={"created_at": created_at, "updated_at": created_at},
    )
    database.add(mailing_list)
    await database.commit()
    await database.refresh(mailing_list)
    return await _mailing_list_response(database, mailing_list.id)


@router.patch("/{id}", response_model=MailingListResponse)
async def update_list(
    id: int,
    data: MailingListUpdate,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    mailing_list = await database.get(MailingList, id)
    if mailing_list is None:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    if not user_can(user_context.permissions, EDIT, "MailingList", mailing_list):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    mailing_list.sqlmodel_update(
        data.model_dump(exclude_unset=True),
        update={"updated_at": now()},
    )
    database.add(mailing_list)
    await database.commit()
    return await _mailing_list_response(database, id)


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_list(
    id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    mailing_list = await database.get(MailingList, id)
    if mailing_list is None:
        raise HTTPException(status_code=404, detail="Mailing list not found")
    if not user_can(user_context.permissions, DELETE, "MailingList", mailing_list):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    await database.delete(mailing_list)
    await database.commit()


@router.post("/{id}/members", response_model=MailingListMemberResponse)
async def create_membership(
    id: int,
    data: MailingListMemberCreate,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, CREATE, "MailingList"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    if await database.get(MailingList, id) is None:
        raise HTTPException(status_code=404, detail="Mailing list not found")

    user = await database.get(User, data.user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    existing_membership = (
        await database.exec(
            select(MailingListMember).where(
                MailingListMember.mailing_list_id == id,
                MailingListMember.user_id == data.user_id,
            )
        )
    ).first()
    if existing_membership is not None:
        raise HTTPException(status_code=409, detail="User is already a member")

    created_at = now()
    membership = MailingListMember.model_validate(
        data,
        update={
            "mailing_list_id": id,
            "created_at": created_at,
            "updated_at": created_at,
        },
    )
    database.add(membership)
    await database.commit()
    await database.refresh(membership)
    return MailingListMemberResponse(
        id=membership.id,
        user_id=membership.user_id,
        mailing_list_id=membership.mailing_list_id,
        created_at=membership.created_at,
        updated_at=membership.updated_at,
        user=UserBasicResponse.model_validate(user),
    )


@router.delete("/{id}/memberships/{membership_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_membership(
    id: int,
    membership_id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    membership = await database.get(MailingListMember, membership_id)
    if membership is None or membership.mailing_list_id != id:
        raise HTTPException(status_code=404, detail="Membership not found")
    if not user_can(user_context.permissions, DELETE, "MailingList", membership):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    await database.delete(membership)
    await database.commit()


@router.post("/{id}/emails", response_model=MailingListEmailResponse)
async def create_email_membership(
    id: int,
    data: MailingListEmailCreate,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    if not user_can(user_context.permissions, CREATE, "MailingList"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    if await database.get(MailingList, id) is None:
        raise HTTPException(status_code=404, detail="Mailing list not found")

    email = data.email.strip()
    existing_email = (
        await database.exec(
            select(MailingListEmail).where(
                MailingListEmail.mailing_list_id == id,
                func.lower(MailingListEmail.email) == email.lower(),
            )
        )
    ).first()
    if existing_email is not None:
        raise HTTPException(status_code=409, detail="Email is already a member")

    created_at = now()
    email_membership = MailingListEmail(
        mailing_list_id=id,
        email=email,
        created_at=created_at,
        updated_at=created_at,
    )
    database.add(email_membership)
    await database.commit()
    await database.refresh(email_membership)
    return email_membership


@router.delete("/{id}/emails/{email_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_email_membership(
    id: int,
    email_id: int,
    database: Database,
    user_context: Annotated[UserContext, Depends(get_current_user)],
):
    email_membership = await database.get(MailingListEmail, email_id)
    if email_membership is None or email_membership.mailing_list_id != id:
        raise HTTPException(status_code=404, detail="Email membership not found")
    if not user_can(user_context.permissions, DELETE, "MailingList", email_membership):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    await database.delete(email_membership)
    await database.commit()
