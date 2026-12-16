from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError


_SUPPORTED_FORMATS = {
    "JPEG": ("jpg", "image/jpeg"),
    "PNG": ("png", "image/png"),
    "WEBP": ("webp", "image/webp"),
}


def compress_image(data: bytes) -> tuple[bytes, str, str]:
    try:
        with Image.open(BytesIO(data)) as source:
            image_format = source.format
            if image_format not in _SUPPORTED_FORMATS:
                raise ValueError("Unsupported image format")

            source.load()
            image = ImageOps.exif_transpose(source)
            output = BytesIO()
            options: dict[str, int | bool] = {"optimize": True}

            if image_format in {"JPEG", "WEBP"}:
                options["quality"] = 85
            if image_format == "WEBP":
                options["method"] = 6
            if image_format == "JPEG" and image.mode not in {"L", "RGB", "CMYK"}:
                image = image.convert("RGB")

            image.save(output, format=image_format, **options)
    except ValueError:
        raise
    except (OSError, UnidentifiedImageError) as exc:
        raise ValueError("Uploaded file is not a valid image") from exc

    extension, content_type = _SUPPORTED_FORMATS[image_format]
    compressed = output.getvalue()
    if len(compressed) >= len(data):
        compressed = data

    return compressed, extension, content_type


def create_thumbnail(data: bytes, max_dimension: int = 1200) -> tuple[bytes, str, str]:
    try:
        with Image.open(BytesIO(data)) as source:
            source.load()
            image = ImageOps.exif_transpose(source)
            image.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)

            if image.mode not in {"RGB", "RGBA"}:
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

            output = BytesIO()
            image.save(output, format="WEBP", quality=75, method=6)
    except (OSError, UnidentifiedImageError) as exc:
        raise ValueError("Uploaded file is not a valid image") from exc

    return output.getvalue(), "webp", "image/webp"
