import asyncio

from sqlalchemy import text

from app.database import create_engine


async def migrate():
    with create_engine() as engine:
        async with engine.begin() as connection:
            await connection.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS mailing_list_emails (
                        id SERIAL PRIMARY KEY,
                        mailing_list_id INTEGER NOT NULL
                            REFERENCES mailing_lists(id) ON DELETE CASCADE,
                        email VARCHAR NOT NULL,
                        created_at TIMESTAMP NULL,
                        updated_at TIMESTAMP NULL
                    )
                    """
                )
            )


if __name__ == "__main__":
    asyncio.run(migrate())
