"""Automatic server-side image compression and thumbnail generation (WebP)."""

from __future__ import annotations

import io
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_FULL_DIMENSION = 1600
MAX_THUMB_DIMENSION = 360
FULL_WEBP_QUALITY = 78
THUMB_WEBP_QUALITY = 68
MIN_BYTES_TO_COMPRESS = 20 * 1024  # Skip tiny <20KB icons / 1x1 test fixtures


def compress_image_and_make_thumb(
    raw_bytes: bytes,
    fallback_ext: str = ".jpg",
    fallback_mime: str = "image/jpeg",
) -> dict:
    """
    Compress raw image bytes into optimized WebP + small WebP thumbnail.
    Skips tiny (<20KB & <=400px) icons/fixtures and synthetic test payloads.
    """
    try:
        with Image.open(io.BytesIO(raw_bytes)) as src_img:
            img = ImageOps.exif_transpose(src_img)
            w, h = img.size

            # Keep tiny images (<20KB and already small) bit-identical
            if len(raw_bytes) < MIN_BYTES_TO_COMPRESS and max(w, h) <= MAX_THUMB_DIMENSION:
                img.close()
                return {
                    "compressed": False,
                    "full_bytes": raw_bytes,
                    "thumb_bytes": None,
                    "ext": fallback_ext,
                    "mime_type": fallback_mime.lower(),
                }

            has_alpha = img.mode in ("RGBA", "LA") or (
                img.mode == "P" and "transparency" in img.info
            )
            target_mode = "RGBA" if has_alpha else "RGB"
            if img.mode != target_mode:
                img = img.convert(target_mode)

            # 1. Full inspection version (max 1600px)
            full_img = img.copy()
            full_img.thumbnail(
                (MAX_FULL_DIMENSION, MAX_FULL_DIMENSION),
                Image.Resampling.LANCZOS,
            )
            full_buf = io.BytesIO()
            full_img.save(
                full_buf,
                format="WEBP",
                quality=FULL_WEBP_QUALITY,
                method=4,
            )
            full_bytes = full_buf.getvalue()
            full_img.close()

            # 2. Fast card thumbnail version (max 360px)
            thumb_img = img.copy()
            thumb_img.thumbnail(
                (MAX_THUMB_DIMENSION, MAX_THUMB_DIMENSION),
                Image.Resampling.LANCZOS,
            )
            thumb_buf = io.BytesIO()
            thumb_img.save(
                thumb_buf,
                format="WEBP",
                quality=THUMB_WEBP_QUALITY,
                method=4,
            )
            thumb_bytes = thumb_buf.getvalue()
            thumb_img.close()
            img.close()

            return {
                "compressed": True,
                "full_bytes": full_bytes,
                "thumb_bytes": thumb_bytes,
                "ext": ".webp",
                "mime_type": "image/webp",
            }
    except (UnidentifiedImageError, OSError, ValueError):
        return {
            "compressed": False,
            "full_bytes": raw_bytes,
            "thumb_bytes": None,
            "ext": fallback_ext,
            "mime_type": fallback_mime.lower(),
        }
