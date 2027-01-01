"""User profile storage & avatar image processing for all authenticated roles (admin, technician, visitor)."""
from __future__ import annotations

import base64
from datetime import datetime, timezone
import io
import json
import os
from pathlib import Path
import re
from typing import Any

from PIL import Image, ImageOps

from app.models.accounts import User
from app.models.operations_extended import OperationalAuditLog

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SAFE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")

AVATAR_PAYLOAD_KEYS = (
    "avatar_data_url",
    "avatar_data",
    "avatar_base64",
    "avatar_url",
    "avatar",
    "photo_data",
    "photo_base64",
    "photo_url",
    "photo",
    "profile_photo",
    "profile_image",
    "image_data",
    "image_base64",
)


def _avatars_dir(uploads_dir: Path) -> Path:
    d = Path(uploads_dir).resolve() / "avatars"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _meta_file(uploads_dir: Path) -> Path:
    return _avatars_dir(uploads_dir) / "profiles_meta.json"


def _load_all_meta(uploads_dir: Path) -> dict[str, dict[str, Any]]:
    mf = _meta_file(uploads_dir)
    if not mf.is_file():
        return {}
    try:
        raw = json.loads(mf.read_text(encoding="utf-8"))
        return raw if isinstance(raw, dict) else {}
    except Exception:
        return {}


def _save_all_meta(uploads_dir: Path, data: dict[str, dict[str, Any]]) -> None:
    mf = _meta_file(uploads_dir)
    tmp = mf.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, mf)


def resolve_avatar_file(uploads_dir: Path, user_id: str) -> Path | None:
    uid = (user_id or "").strip()
    if not SAFE_ID_RE.fullmatch(uid):
        return None
    av_dir = _avatars_dir(uploads_dir)
    candidate = (av_dir / f"{uid}.webp").resolve()
    if candidate.parent != av_dir or not candidate.is_file():
        return None
    return candidate


def _load_legacy_v14_entry(instance_dir: Path | None, user_id: str) -> dict[str, Any]:
    if instance_dir is None:
        return {}
    leg = Path(instance_dir) / "user_profiles.json"
    if not leg.is_file():
        return {}
    try:
        raw = json.loads(leg.read_text(encoding="utf-8"))
        if isinstance(raw, dict) and isinstance(raw.get(str(user_id)), dict):
            return dict(raw[str(user_id)])
    except Exception:
        pass
    return {}


def get_user_profile_extras(
    uploads_dir: Path,
    db_session,
    user: User | None,
    instance_dir: Path | None = None,
) -> dict[str, Any]:
    if user is None:
        return {
            "full_name": "",
            "display_name": "",
            "recovery_email": "",
            "email": "",
            "avatar_url": "",
            "avatar_data_url": "",
            "avatar_data": "",
            "avatar": "",
            "photo_url": "",
            "profile_photo": "",
            "has_avatar": False,
        }
    uid = str(user.id)
    meta_all = _load_all_meta(uploads_dir)
    entry = meta_all.get(uid, {}) if isinstance(meta_all.get(uid), dict) else {}
    leg_entry = _load_legacy_v14_entry(instance_dir, uid)

    disp = str(getattr(user, "display_name", None) or getattr(user, "full_name", None) or user.username or "").strip()

    email = str(entry.get("recovery_email") or leg_entry.get("recovery_email") or "").strip()
    if not email and hasattr(user, "recovery_email"):
        email = str(getattr(user, "recovery_email") or "").strip()
    if not email and getattr(user, "role", "") == "admin" and hasattr(db_session, "scalar"):
        try:
            from sqlalchemy import select
            from app.models.security import AdminSecuritySettings
            adm = db_session.scalar(
                select(AdminSecuritySettings).where(AdminSecuritySettings.admin_user_id == user.id)
            )
            if adm is not None and getattr(adm, "recovery_email", None):
                email = str(adm.recovery_email).strip()
        except Exception:
            pass

    av_file = resolve_avatar_file(uploads_dir, uid)
    avatar_url = ""
    avatar_data_url = ""
    if av_file is not None:
        ver = entry.get("avatar_ver") or int(av_file.stat().st_mtime)
        avatar_url = f"/api/auth/avatar/{uid}?v={ver}"
        b64 = base64.b64encode(av_file.read_bytes()).decode("ascii")
        avatar_data_url = f"data:image/webp;base64,{b64}"
    elif leg_entry.get("avatar_data_url"):
        avatar_data_url = str(leg_entry["avatar_data_url"])
        avatar_url = avatar_data_url
    elif hasattr(user, "avatar_url") and getattr(user, "avatar_url"):
        avatar_url = str(getattr(user, "avatar_url"))
        avatar_data_url = avatar_url

    return {
        "display_name": disp,
        "full_name": disp,
        "recovery_email": email,
        "email": email,
        "avatar_url": avatar_url,
        "avatar_data_url": avatar_data_url,
        "avatar_data": avatar_data_url or avatar_url,
        "avatar": avatar_data_url or avatar_url,
        "photo_url": avatar_url,
        "profile_photo": avatar_url,
        "has_avatar": bool(avatar_url or avatar_data_url),
        "is_supervisor": bool(getattr(user, "role", "") == "technician" and (entry.get("is_supervisor") or leg_entry.get("is_supervisor"))),
        "job_title_ar": ("مشرف" if (getattr(user, "role", "") == "technician" and (entry.get("is_supervisor") or leg_entry.get("is_supervisor"))) else ("فني" if getattr(user, "role", "") == "technician" else ("زائر" if getattr(user, "role", "") == "visitor" else "مدير النظام"))),
    }


def _decode_avatar_bytes(payload: dict[str, Any], files=None) -> tuple[bytes | None, bool, str | None]:
    """Return (raw_image_bytes, keep_existing_only, error_code)."""
    if files:
        for key in ("avatar", "photo", "profile_photo", "image", "file"):
            if key in files and getattr(files[key], "filename", ""):
                data = files[key].read()
                if data:
                    return (data, False, None)
        for fobj in files.values():
            if getattr(fobj, "filename", ""):
                data = fobj.read()
                if data:
                    return (data, False, None)

    for key in AVATAR_PAYLOAD_KEYS:
        val = payload.get(key)
        if not isinstance(val, str):
            continue
        s = val.strip()
        if not s:
            continue
        if s.startswith("/api/auth/avatar/") or s.startswith("http://") or s.startswith("https://"):
            return (None, True, None)
        if s.startswith("data:"):
            comma = s.find(",")
            if comma == -1:
                return (None, False, "invalid_avatar_data_uri")
            b64_part = s[comma + 1 :].strip()
            try:
                return (base64.b64decode(b64_part, validate=False), False, None)
            except Exception:
                return (None, False, "invalid_avatar_base64")
        if len(s) > 64:
            try:
                return (base64.b64decode(s, validate=False), False, None)
            except Exception:
                return (None, False, "invalid_avatar_base64")

    return (None, True, None)


def _save_avatar_webp(uploads_dir: Path, user_id: str, raw_bytes: bytes) -> tuple[bool, str]:
    uid = (user_id or "").strip()
    if not SAFE_ID_RE.fullmatch(uid):
        return (False, "invalid_user_id")
    try:
        with Image.open(io.BytesIO(raw_bytes)) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
                rgba = im.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (255, 255, 255))
                bg.paste(rgba, mask=rgba.split()[3])
                rgb = bg
            else:
                rgb = im.convert("RGB")
            square = ImageOps.fit(rgb, (192, 192), method=Image.Resampling.LANCZOS)
            out_dir = _avatars_dir(uploads_dir)
            dest = out_dir / f"{uid}.webp"
            tmp = out_dir / f"{uid}.webp.tmp"
            square.save(tmp, format="WEBP", quality=82, method=4)
            os.replace(tmp, dest)
        return (True, "")
    except Exception:
        return (False, "invalid_image_file")


def update_user_profile(
    uploads_dir: Path,
    db_session,
    user: User,
    payload: dict[str, Any],
    files=None,
    instance_dir: Path | None = None,
) -> tuple[bool, int, dict[str, Any]]:
    # 1. Display Name / Full Name (supports both full_name from jade_rbac_ui.js and display_name)
    name_key_present = any(k in payload for k in ("display_name", "full_name", "name"))
    if name_key_present:
        if "display_name" in payload:
            raw_name = payload.get("display_name")
        elif "full_name" in payload:
            raw_name = payload.get("full_name")
        else:
            raw_name = payload.get("name")
        clean_name = str(raw_name or "").strip()
        if len(clean_name) < 2:
            return (False, 400, {"error": "display_name_required"})
        if len(clean_name) > 120:
            clean_name = clean_name[:120]
        user.display_name = clean_name
        if hasattr(user, "full_name"):
            try:
                setattr(user, "full_name", clean_name)
            except Exception:
                pass

    # 2. Optional Recovery Email
    meta_all = _load_all_meta(uploads_dir)
    uid = str(user.id)
    entry = dict(meta_all.get(uid) or {})

    email_key_present = ("recovery_email" in payload) or ("email" in payload)
    if email_key_present:
        raw_email = payload.get("recovery_email") if "recovery_email" in payload else payload.get("email")
        clean_email = str(raw_email or "").strip()
        if clean_email and not EMAIL_RE.fullmatch(clean_email):
            return (False, 400, {"error": "invalid_recovery_email"})
        entry["recovery_email"] = clean_email
        if hasattr(user, "recovery_email"):
            try:
                setattr(user, "recovery_email", clean_email or None)
            except Exception:
                pass
        if getattr(user, "role", "") == "admin" and clean_email and hasattr(db_session, "scalar"):
            try:
                from sqlalchemy import select
                from app.models.security import AdminSecuritySettings
                adm = db_session.scalar(
                    select(AdminSecuritySettings).where(AdminSecuritySettings.admin_user_id == user.id)
                )
                if adm is not None:
                    adm.recovery_email = clean_email
            except Exception:
                pass

    # 3. Profile Photo / Avatar
    explicit_clear = bool(
        payload.get("remove_avatar")
        or payload.get("clear_avatar")
        or ("avatar_data_url" in payload and payload.get("avatar_data_url") == "")
    )
    if explicit_clear:
        old_av = resolve_avatar_file(uploads_dir, uid)
        if old_av is not None:
            try:
                old_av.unlink()
            except OSError:
                pass
        entry.pop("avatar_ver", None)
    else:
        raw_img, _keep, err_code = _decode_avatar_bytes(payload, files=files)
        if err_code:
            return (False, 400, {"error": err_code})
        if raw_img is not None:
            ok_img, img_err = _save_avatar_webp(uploads_dir, uid, raw_img)
            if not ok_img:
                return (False, 400, {"error": img_err})
            prev_ver = int(entry.get("avatar_ver") or 0)
            now_ver = int(datetime.now(timezone.utc).timestamp() * 1000)
            entry["avatar_ver"] = max(prev_ver + 1, now_ver)

    entry["updated_at"] = datetime.now(timezone.utc).isoformat()
    meta_all[uid] = entry
    _save_all_meta(uploads_dir, meta_all)

    extras = get_user_profile_extras(uploads_dir, db_session, user, instance_dir=instance_dir)
    if hasattr(user, "avatar_url"):
        try:
            setattr(user, "avatar_url", extras["avatar_url"] or None)
        except Exception:
            pass

    try:
        db_session.add(
            OperationalAuditLog(
                actor_user_id=user.id,
                action="update_own_profile",
                entity_type="user",
                entity_id=user.id,
                details={
                    "display_name": user.display_name,
                    "has_recovery_email": bool(extras["recovery_email"]),
                    "has_avatar": extras["has_avatar"],
                },
            )
        )
    except Exception:
        pass

    db_session.commit()

    user_summary = {
        "id": user.id,
        "user_id": user.id,
        "username": user.username,
        "role": user.role,
        **extras,
    }
    return (
        True,
        200,
        {
            "ok": True,
            "status": "saved",
            **user_summary,
            "user": user_summary,
        },
    )
