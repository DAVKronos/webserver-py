from fastapi import UploadFile
import hashlib
from pathlib import Path
import os
from .dependencies import Database
from datetime import datetime

from .models.files import File

def generate_unique_filename(upload_file: UploadFile) -> str:
    original_name = upload_file.filename or "upload"
    timestamp = datetime.utcnow().isoformat()
    hash_input = f"{original_name}-{timestamp}".encode()
    hashed = hashlib.sha1(hash_input).hexdigest()
    extension = os.path.splitext(original_name)[1]
    return f"{hashed}{extension}"

async def store_file(
    database: Database,
    file: UploadFile,
    path: Path,
    *,
    content_type: str | None = None,
) -> File:
    filename = generate_unique_filename(file)
    path.mkdir(parents=True, exist_ok=True)
    file_path = path / filename
    contents = await file.read()
    file_path.write_bytes(contents)

    db_file = File(
        content_type=content_type or file.content_type or "application/octet-stream",
        path="/" + file_path.as_posix().lstrip("/"),
        file_size=len(contents),
    )
    database.add(db_file)
    await database.commit()
    await database.refresh(db_file)
    return db_file


def delete_file_from_disk(db_file: File) -> None:
    relative_path = db_file.path.replace("\\", "/").lstrip("/")
    file_path = Path(relative_path)

    if file_path.exists():
        file_path.unlink()
