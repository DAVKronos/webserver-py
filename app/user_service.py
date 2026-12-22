from sqlalchemy import delete, select, text, update
from sqlmodel.ext.asyncio.session import AsyncSession

from .file_utils import delete_file_from_disk
from .models.agendaitem import AgendaItem, Subscription
from .models.announcement import Announcement
from .models.committees import CommitteeMember
from .models.documents import Document
from .models.files import File
from .models.news_item import NewsComment, NewsItem
from .models.photos import Photo
from .models.user import User

DUMMY_USER_ID = 1005


async def _file_is_referenced(database: AsyncSession, file_id: int) -> bool:
    reference_queries = (
        select(Document.id).where(Document.file_id == file_id),
        select(Announcement.id).where(Announcement.photo_file_id == file_id),
        select(NewsItem.id).where(NewsItem.photo_file_id == file_id),
        select(Photo.id).where(Photo.file_id == file_id),
        select(Photo.id).where(Photo.thumbnail_file_id == file_id),
        select(User.id).where(User.avatar_file_id == file_id),
    )
    for query in reference_queries:
        if (await database.exec(query)).first() is not None:
            return True
    return False


async def delete_user(database: AsyncSession, user_id: int) -> bool:
    if user_id == DUMMY_USER_ID:
        raise ValueError("The dummy user cannot be deleted.")

    files_to_delete: list[File] = []
    try:
        dummy_user = await database.get(User, DUMMY_USER_ID)
        if dummy_user is None:
            raise ValueError(f"Dummy user {DUMMY_USER_ID} does not exist.")

        user = await database.get(User, user_id)
        if user is None:
            await database.rollback()
            return False

        avatar_file = (
            await database.get(File, user.avatar_file_id)
            if user.avatar_file_id is not None
            else None
        )

        await database.exec(
            update(NewsItem)
            .where(NewsItem.creator_id == user_id)
            .values(creator_id=DUMMY_USER_ID)
        )
        await database.exec(
            update(NewsItem)
            .where(NewsItem.approved_by == user_id)
            .values(approved_by=DUMMY_USER_ID)
        )
        await database.exec(
            update(NewsComment)
            .where(NewsComment.user_id == user_id)
            .values(user_id=DUMMY_USER_ID)
        )
        await database.exec(
            update(AgendaItem)
            .where(AgendaItem.created_by_user_id == user_id)
            .values(created_by_user_id=DUMMY_USER_ID)
        )

        await database.exec(
            delete(CommitteeMember).where(CommitteeMember.user_id == user_id)
        )
        await database.execute(
            text("DELETE FROM mailing_list_members WHERE user_id = :user_id"),
            {"user_id": user_id},
        )
        await database.exec(delete(Subscription).where(Subscription.user_id == user_id))
        reset_actions_table = await database.execute(
            text("SELECT to_regclass('reset_password_actions')")
        )
        if reset_actions_table.scalar_one_or_none() is not None:
            await database.execute(
                text("DELETE FROM reset_password_actions WHERE user_id = :user_id"),
                {"user_id": user_id},
            )

        await database.exec(delete(User).where(User.id == user_id))
        await database.flush()

        if (
            avatar_file is not None
            and avatar_file.id is not None
            and not await _file_is_referenced(database, avatar_file.id)
        ):
            await database.exec(delete(File).where(File.id == avatar_file.id))
            files_to_delete.append(avatar_file)

        await database.commit()
    except Exception:
        await database.rollback()
        raise

    for db_file in files_to_delete:
        delete_file_from_disk(db_file)

    return True
