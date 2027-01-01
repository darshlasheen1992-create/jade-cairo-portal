"""JADE v94 — Dedicated Panel Logs Audit Stamping & Historical Backfill.

Ensures every entry in:
  - سجل الصور والمخططات (stage_photos['extra_gallery'])
  - سجل الملاحظات الفنية (stage_photos['card_notes'])
  - سجل بلاغات الأعطال (stage_photos['card_reports'])
  - سجل الصيانة (stage_photos['card_maintenance'])
records and preserves:
  - recorded_by_user_id, recorded_by_username, recorded_by_name (اسم الحساب)
  - created_at (ISO-8601), date_str (YYYY/MM/DD), time_str (hh:mm:ss ص/م), date
and backfills existing records using MediaAsset (uploaded_by_user_id + created_at).
"""
from __future__ import annotations

from datetime import datetime, timezone
import json
import re
from typing import Any

from flask import request
from sqlalchemy import select
from sqlalchemy.orm.attributes import flag_modified

from app.models.accounts import User
from app.models.operations_extended import MediaAsset
from app.models.panels import ElectricalPanel
from app.services.operations import _serialize_panel


LOG_KEYS_V94 = (
    ("extra_photo", "extra_gallery"),
    ("note", "card_notes"),
    ("fault", "card_reports"),
    ("maintenance", "card_maintenance"),
)


def format_ar_date_time_v94(dt: datetime | None = None) -> tuple[str, str, str, str]:
    """Return (iso_str, date_str 'YYYY/MM/DD', time_str 'hh:mm:ss ص/م', combined_str)."""
    now_local = datetime.now().astimezone()
    if dt is None:
        target = now_local
    elif dt.tzinfo is None:
        # SQLite func.now() stores UTC naive timestamps by default
        target = dt.replace(tzinfo=timezone.utc).astimezone()
    else:
        target = dt.astimezone()

    iso_str = target.isoformat(timespec="seconds")
    date_str = target.strftime("%Y/%m/%d")
    h24 = target.hour
    ampm = "م" if h24 >= 12 else "ص"
    h12 = h24 % 12
    if h12 == 0:
        h12 = 12
    time_str = f"{h12:02d}:{target.minute:02d}:{target.second:02d} {ampm}"
    combined = f"{date_str} — {time_str}"
    return iso_str, date_str, time_str, combined


def _parse_existing_date_time_v94(raw_date: str, raw_iso: str) -> tuple[str, str]:
    """Extract (date_str, time_str) from existing ISO or localized Arabic/English string."""
    if raw_iso:
        try:
            s = raw_iso.strip().replace("Z", "+00:00")
            dt = datetime.fromisoformat(s)
            _, d_str, t_str, _ = format_ar_date_time_v94(dt)
            return d_str, t_str
        except Exception:
            pass

    s = str(raw_date or "").strip()
    if not s:
        return "", ""

    for sep in ("—", " - ", "،", ","):
        if sep in s:
            parts = [p.strip() for p in s.split(sep, 1)]
            if len(parts) == 2 and parts[0] and parts[1]:
                return parts[0], parts[1]

    # Check if string has space separating date and clock time (e.g. '2026-12-19 20:06')
    m = re.match(r"^(\S+)\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[صمAPMapm.]+)?)$", s)
    if m:
        return m.group(1).replace("-", "/"), m.group(2)

    # Date only (no time present)
    return s, ""


def backfill_panel_logs_metadata_v94(db: Any) -> int:
    """Enrich existing log entries across all panels with account name, date_str, and time_str."""
    users_map: dict[str, tuple[str, str]] = {}
    admin_fallback: tuple[str, str, str] | None = None
    for u in db.scalars(select(User)).all():
        uname = str(getattr(u, "username", "") or "").strip()
        dname = str(getattr(u, "display_name", "") or uname or "مستخدم").strip()
        users_map[str(u.id)] = (uname, dname)
        if getattr(u, "role", "") == "admin" and admin_fallback is None:
            admin_fallback = (str(u.id), uname, dname)

    media_map: dict[str, tuple[str | None, datetime | None]] = {}
    for ma in db.scalars(select(MediaAsset)).all():
        media_map[str(ma.id)] = (
            str(ma.uploaded_by_user_id) if ma.uploaded_by_user_id else None,
            ma.created_at,
        )

    updated_panels = 0
    for panel in db.scalars(select(ElectricalPanel)).all():
        sp = dict(panel.stage_photos or {})
        panel_changed = False
        panel_creator_id = str(getattr(panel, "created_by_user_id", "") or "").strip()

        for _, sp_key in LOG_KEYS_V94:
            arr = sp.get(sp_key)
            if not isinstance(arr, list) or not arr:
                continue
            new_arr = []
            arr_changed = False
            for raw_item in arr:
                if not isinstance(raw_item, dict):
                    new_arr.append(raw_item)
                    continue
                it = dict(raw_item)
                item_changed = False

                mid = str(it.get("media_id") or it.get("photo_id") or "").strip()
                ma_uid, ma_dt = media_map.get(mid, (None, None)) if mid else (None, None)

                # 1. Backfill Account Name & User ID if missing
                uid = str(it.get("recorded_by_user_id") or "").strip()
                uname = str(it.get("recorded_by_username") or "").strip()
                dname = str(it.get("recorded_by_name") or "").strip()

                if not uid and ma_uid and ma_uid in users_map:
                    uid = ma_uid
                    uname, dname = users_map[ma_uid]
                    item_changed = True
                elif uid and uid in users_map and (not uname or not dname):
                    u_un, u_dn = users_map[uid]
                    uname = uname or u_un
                    dname = dname or u_dn
                    item_changed = True
                elif not uid and not uname and not dname:
                    if panel_creator_id and panel_creator_id in users_map:
                        uid = panel_creator_id
                        uname, dname = users_map[panel_creator_id]
                        item_changed = True
                    elif admin_fallback is not None:
                        uid, uname, dname = admin_fallback
                        item_changed = True

                if uid and it.get("recorded_by_user_id") != uid:
                    it["recorded_by_user_id"] = uid
                    item_changed = True
                if uname and it.get("recorded_by_username") != uname:
                    it["recorded_by_username"] = uname
                    item_changed = True
                if dname and it.get("recorded_by_name") != dname:
                    it["recorded_by_name"] = dname
                    item_changed = True

                # 2. Backfill Date AND Time if missing
                cur_d = str(it.get("date_str") or "").strip()
                cur_t = str(it.get("time_str") or "").strip()
                cur_iso = str(it.get("created_at") or "").strip()

                if not cur_d or not cur_t:
                    p_d, p_t = _parse_existing_date_time_v94(str(it.get("date") or ""), cur_iso)
                    if (not p_d or not p_t) and ma_dt is not None:
                        iso_m, d_m, t_m, _ = format_ar_date_time_v94(ma_dt)
                        cur_iso = cur_iso or iso_m
                        p_d = p_d or d_m
                        p_t = p_t or t_m
                    if not p_d:
                        iso_n, d_n, t_n, _ = format_ar_date_time_v94(getattr(panel, "updated_at", None) or getattr(panel, "created_at", None))
                        cur_iso = cur_iso or iso_n
                        p_d = d_n
                        p_t = p_t or t_n
                    if p_d and p_d != cur_d:
                        it["date_str"] = p_d
                        cur_d = p_d
                        item_changed = True
                    if p_t and p_t != cur_t:
                        it["time_str"] = p_t
                        cur_t = p_t
                        item_changed = True
                    if cur_iso and it.get("created_at") != cur_iso:
                        it["created_at"] = cur_iso
                        item_changed = True
                    if cur_d and cur_t:
                        comb = f"{cur_d} — {cur_t}"
                        if not str(it.get("date") or "").strip() or (cur_t not in str(it.get("date") or "")):
                            it["date"] = comb
                            item_changed = True

                if item_changed:
                    arr_changed = True
                new_arr.append(it)

            if arr_changed:
                sp[sp_key] = new_arr
                panel_changed = True

        if panel_changed:
            panel.stage_photos = sp
            flag_modified(panel, "stage_photos")
            updated_panels += 1

    if updated_panels:
        db.commit()
    return updated_panels


def register_v94_panel_logs_hooks(api_bp: Any, _db: Any, _actor: Any) -> None:
    """Register lazy backfill + authoritative server-side stamping on card-record mutations."""
    if getattr(api_bp, "_jade_v94_panel_logs_registered", False):
        return
    api_bp._jade_v94_panel_logs_registered = True
    state_v94 = {"backfilled": False}

    @api_bp.after_request
    def _stamp_and_backfill_logs_v94(response):
        db = None
        try:
            if not state_v94["backfilled"]:
                state_v94["backfilled"] = True
                db = _db()
                backfill_panel_logs_metadata_v94(db)
        except Exception:
            try:
                if db is not None:
                    db.rollback()
            except Exception:
                pass

        try:
            if (
                request.method == "POST"
                and request.path.startswith("/api/panels/")
                and request.path.endswith("/card-record")
                and response.status_code == 200
            ):
                payload = request.get_json(silent=True) or {}
                rtype = str(payload.get("record_type") or "").strip().lower()
                op_mode = str(payload.get("op") or "add").strip().lower()
                key_map = dict(LOG_KEYS_V94)
                sp_key = key_map.get(rtype)
                if sp_key and op_mode in ("", "add", "edit"):
                    db = db or _db()
                    actor, err = _actor(db)
                    pcode = (request.view_args or {}).get("panel_code")
                    if not err and actor and pcode:
                        panel = db.query(ElectricalPanel).filter_by(panel_code=str(pcode).strip()).first()
                        if panel is not None:
                            u_obj = db.get(User, actor.user_id)
                            uname = str(getattr(u_obj, "username", None) or getattr(actor, "username", "") or "").strip()
                            dname = str(getattr(u_obj, "display_name", None) or uname or "مستخدم").strip()
                            sp = dict(panel.stage_photos or {})
                            arr = list(sp.get(sp_key) or [])
                            target_idx = 0 if op_mode in ("", "add") else int(payload.get("edit_index", -1))
                            if 0 <= target_idx < len(arr) and isinstance(arr[target_idx], dict):
                                rec = dict(arr[target_idx])
                                iso_now, d_now, t_now, comb_now = format_ar_date_time_v94()
                                if op_mode in ("", "add"):
                                    rec["recorded_by_user_id"] = str(actor.user_id)
                                    rec["recorded_by_username"] = uname
                                    rec["recorded_by_name"] = dname
                                    rec["created_at"] = iso_now
                                    rec["date_str"] = d_now
                                    rec["time_str"] = t_now
                                    rec["date"] = comb_now
                                else:
                                    rec["recorded_by_user_id"] = rec.get("recorded_by_user_id") or str(actor.user_id)
                                    rec["recorded_by_username"] = rec.get("recorded_by_username") or uname
                                    rec["recorded_by_name"] = rec.get("recorded_by_name") or dname
                                    if not rec.get("date_str") or not rec.get("time_str"):
                                        p_d, p_t = _parse_existing_date_time_v94(
                                            str(rec.get("date") or ""),
                                            str(rec.get("created_at") or ""),
                                        )
                                        rec["date_str"] = rec.get("date_str") or p_d or d_now
                                        rec["time_str"] = rec.get("time_str") or p_t or t_now
                                    rec["created_at"] = rec.get("created_at") or iso_now
                                    rec["date"] = f"{rec['date_str']} — {rec['time_str']}"
                                    rec["updated_at"] = comb_now
                                    rec["updated_date_str"] = d_now
                                    rec["updated_time_str"] = t_now
                                    rec["updated_by_name"] = dname
                                    rec["updated_by_username"] = uname

                                arr[target_idx] = rec
                                sp[sp_key] = arr
                                panel.stage_photos = sp
                                flag_modified(panel, "stage_photos")
                                db.commit()

                                body_json = response.get_json(silent=True)
                                if isinstance(body_json, dict) and "panel" in body_json:
                                    body_json["panel"] = _serialize_panel(panel)
                                    response.set_data(json.dumps(body_json, ensure_ascii=False))
        except Exception:
            try:
                if db is not None:
                    db.rollback()
            except Exception:
                pass
        return response
