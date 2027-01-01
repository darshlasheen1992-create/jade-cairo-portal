"""JADE_CAIRO_PANELS v87 - Easy Hierarchical Panel Creation & Multi-Panel Shared Breaker Service."""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
import re
from typing import Any

from flask import jsonify, request
from sqlalchemy.orm.attributes import flag_modified

from app.models.operations_extended import ChangeRequest, OperationalAuditLog
from app.models.panels import ElectricalPanel
from app.security.permissions import authorize_action
from app.services import feeder_tree_link_v65 as _ftl65
from app.services import tr_diagrams as _trd
from app.services.lineage import TR_SCHEMATIC_TITLES, extract_clean_panel_code, validate_feeder_isolation
from app.services.operations import _clean_opt_text_v66, _serialize_panel
from app.services.ops_notifications_v87 import (
    get_panel_spec_thresholds_v87,
    read_json_body_safe_v87,
    record_critical_event_v87,
    resolve_actor_display_name_v87,
)
from app.services.panel_lookups_v57 import load_saved_lookups, save_lookup_values

DEFAULT_TR_TITLES_V106: dict[int, tuple[str, str, str]] = {
    1: ("محول 1 - المبنى الإداري", "Trafo 1 - İdari Bina", "Transformer 1 - Admin Building"),
    2: ("محول 2 - القص والطباعة", "Trafo 2 - Kesim ve Baskı", "Transformer 2 - Cutting & Printing"),
    3: ("محول 3 - الإنتاج الجديد", "Trafo 3 - Yeni Üretim", "Transformer 3 - New Production"),
    4: ("محول 4 - الإنتاج القديم", "Trafo 4 - Eski Üretim", "Transformer 4 - Old Production"),
    5: ("محول 5 - الكندية", "Trafo 5 - Kanadiya", "Transformer 5 - El-Kanadiya"),
    6: ("محول 6 - المصنع الجديد", "Trafo 6 - Yeni Fabrika", "Transformer 6 - New Factory"),
}

_LEGACY_V85_EN_TITLES = {
    "TR-1 Admin Building (1600A)",
    "TR-2 Cutting & Printing (2500A)",
    "TR-3 New Production (2165A)",
    "TR-4 Old Production (2500A)",
    "TR-5 El-Kanadiya (3200A)",
    "TR-6 New Factory (1600A)",
}

_AR_PHRASE_TO_EN_TR_V106: tuple[tuple[str, str, str], ...] = (
    ("المبنى الإداري", "Admin Building", "İdari Bina"),
    ("المبني الاداري", "Admin Building", "İdari Bina"),
    ("القص والطباعة", "Cutting & Printing", "Kesim ve Baskı"),
    ("القص والطباعه", "Cutting & Printing", "Kesim ve Baskı"),
    ("الإنتاج الجديد", "New Production", "Yeni Üretim"),
    ("الانتاج الجديد", "New Production", "Yeni Üretim"),
    ("الإنتاج القديم", "Old Production", "Eski Üretim"),
    ("الانتاج القديم", "Old Production", "Eski Üretim"),
    ("المصنع الجديد", "New Factory", "Yeni Fabrika"),
    ("المصنع القديم", "Old Factory", "Eski Fabrika"),
    ("التعبئة والتغليف", "Packing & Packaging", "Paketleme"),
    ("محطة المياه", "Water Station", "Su İstasyonu"),
    ("معالجة المياه", "Water Treatment", "Su Arıtma"),
    ("غرفة المحول", "Transformer Room", "Trafo Odası"),
    ("لوحة رئيسية", "Main Panel", "Ana Pano"),
    ("الكندية", "El-Kanadiya", "Kanadiya"),
    ("الكنديه", "El-Kanadiya", "Kanadiya"),
    ("الإدارة", "Administration", "İdare"),
    ("الاداره", "Administration", "İdare"),
    ("الغزل", "Spinning", "İplik"),
    ("النسيج", "Weaving", "Dokuma"),
    ("التريكو", "Knitting", "Örme"),
    ("الحياكة", "Knitting", "Örme"),
    ("الصباغة", "Dyeing", "Boyahane"),
    ("الصباغه", "Dyeing", "Boyahane"),
    ("التجهيز", "Finishing", "Terbiye"),
    ("الخياطة", "Sewing", "Dikim"),
    ("التفصيل", "Tailoring", "Kesim-Dikim"),
    ("الطباعة", "Printing", "Baskı"),
    ("القص", "Cutting", "Kesim"),
    ("التعبئة", "Packing", "Paketleme"),
    ("المخازن", "Warehouses", "Depolar"),
    ("المخزن", "Warehouse", "Depo"),
    ("الجودة", "Quality", "Kalite"),
    ("الصيانة", "Maintenance", "Bakım"),
    ("الغلايات", "Boilers", "Kazan Dairesi"),
    ("الكمبروسرات", "Compressors", "Kompresör"),
    ("التكييف", "HVAC", "Klima"),
    ("التشيلر", "Chiller", "Chiller"),
    ("المولدات", "Generators", "Jeneratörler"),
    ("المولد", "Generator", "Jeneratör"),
    ("الطوارئ", "Emergency", "Acil"),
    ("الإنارة", "Lighting", "Aydınlatma"),
    ("الاناره", "Lighting", "Aydınlatma"),
    ("عنبر", "Hall", "Salon"),
    ("صالة", "Hall", "Salon"),
    ("صاله", "Hall", "Salon"),
    ("مبنى", "Building", "Bina"),
    ("مبني", "Building", "Bina"),
    ("قسم", "Dept.", "Bölüm"),
    ("خط", "Line", "Hat"),
    ("رقم", "No.", "No."),
    ("رئيسي", "Main", "Ana"),
    ("الرئيسية", "Main", "Ana"),
    ("رئيسية", "Main", "Ana"),
    ("الرئيسي", "Main", "Ana"),
    ("الفرعية", "Sub", "Tali"),
    ("فرعية", "Sub", "Tali"),
    ("فرعي", "Sub", "Tali"),
    ("الفرعي", "Sub", "Tali"),
    ("الجديدة", "New", "Yeni"),
    ("جديدة", "New", "Yeni"),
    ("الجديد", "New", "Yeni"),
    ("جديد", "New", "Yeni"),
    ("القديمة", "Old", "Eski"),
    ("قديمة", "Old", "Eski"),
    ("القديم", "Old", "Eski"),
    ("قديم", "Old", "Eski"),
    ("جاد", "Jade", "Jade"),
)

_AR_CHAR_TRANSLIT_V106 = {
    "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ب": "b", "ت": "t", "ث": "th",
    "ج": "g", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a",
    "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n",
    "ه": "h", "ة": "a", "و": "w", "ي": "y", "ى": "a", "ئ": "e", "ؤ": "o", "ء": "",
}


def _to_ascii_digits_v106(s: str) -> str:
    return s.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))


def _has_arabic_chars_v106(s: str) -> bool:
    return bool(re.search(r"[\u0600-\u06FF]", str(s or "")))


def _split_tr_title_parts_v106(raw: str, tr_num: int) -> tuple[str, str]:
    s = str(raw or "").strip()
    if not s:
        return (f"محول {tr_num}", "")
    parts = [x.strip() for x in re.split(r"\s+[-–—]\s+|\s*[–—]\s*", s) if x.strip()]
    if len(parts) >= 2:
        return (parts[0], " - ".join(parts[1:]))
    m_leg = re.match(r"^(TR-\d+|Transformer\s+\d+|Trafo\s+\d+|محول\s+\d+)\s+(.+)$", s, flags=re.IGNORECASE)
    if m_leg:
        sub_clean = re.sub(r"\s*\(\d+\s*A\)\s*$", "", m_leg.group(2)).strip()
        return (m_leg.group(1).strip(), sub_clean)
    return (s, "")


def _translate_ar_segment_v106(seg: str, target_lang: str, is_main: bool, tr_num: int) -> str:
    clean = _to_ascii_digits_v106(str(seg or "").strip())
    if not clean:
        return ""
    if not _has_arabic_chars_v106(clean):
        return clean

    # Exact "محول N" / "المحول N" pattern
    m_tr = re.fullmatch(r"(?:ال)?محول(?:\s+رقم)?\s*(\d+)", clean)
    if m_tr:
        n_str = m_tr.group(1)
        return f"Trafo {n_str}" if target_lang == "tr" else f"Transformer {n_str}"

    out = clean
    # Replace known phrases longest-first
    for ar_p, en_p, tr_p in sorted(_AR_PHRASE_TO_EN_TR_V106, key=lambda x: -len(x[0])):
        rep = tr_p if target_lang == "tr" else en_p
        if ar_p in out:
            out = out.replace(ar_p, f" {rep} ")

    # Replace remaining standalone "محول" / "المحول"
    out = re.sub(r"(?:ال)?محول", " Trafo " if target_lang == "tr" else " Transformer ", out)

    # Transliterate any remaining Arabic characters cleanly so EN/TR never display Arabic script
    if _has_arabic_chars_v106(out):
        tokens = []
        for tok in out.split():
            if _has_arabic_chars_v106(tok):
                t_clean = re.sub(r"^ال", "", tok)
                lat = "".join(_AR_CHAR_TRANSLIT_V106.get(ch, ch) for ch in t_clean)
                tokens.append(lat.capitalize() if lat else "")
            else:
                tokens.append(tok)
        out = " ".join(x for x in tokens if x)

    out = re.sub(r"\s+", " ", out).strip(" -–—")
    if not out and is_main:
        return f"Trafo {tr_num}" if target_lang == "tr" else f"Transformer {tr_num}"
    return out


def auto_build_trilingual_tr_titles_v106(
    tr_num: int,
    main_name: str,
    sub_name: str,
    *,
    source_lang: str = "ar",
    explicit_ar: str = "",
    explicit_en: str = "",
    explicit_tr: str = "",
) -> tuple[str, str, str]:
    """Return (title_ar, title_tr, title_en) cleanly formatted for all 3 app languages."""
    src = source_lang if source_lang in ("ar", "en", "tr") else "ar"
    full_primary = f"{main_name} - {sub_name}"[:120] if sub_name else main_name[:120]

    if src == "ar":
        ar_t = explicit_ar or full_primary
        en_main = _translate_ar_segment_v106(main_name, "en", True, tr_num)
        en_sub = _translate_ar_segment_v106(sub_name, "en", False, tr_num) if sub_name else ""
        auto_en = f"{en_main} - {en_sub}"[:120] if en_sub else en_main[:120]

        tr_main = _translate_ar_segment_v106(main_name, "tr", True, tr_num)
        tr_sub = _translate_ar_segment_v106(sub_name, "tr", False, tr_num) if sub_name else ""
        auto_tr = f"{tr_main} - {tr_sub}"[:120] if tr_sub else tr_main[:120]

        en_t = (explicit_en if (explicit_en and not _has_arabic_chars_v106(explicit_en)) else auto_en)[:120]
        tr_t = (explicit_tr if (explicit_tr and not _has_arabic_chars_v106(explicit_tr)) else auto_tr)[:120]
        return (ar_t, tr_t, en_t)

    if src == "en":
        en_t = explicit_en or full_primary
        ar_t = (explicit_ar or f"محول {tr_num}" + (f" - {sub_name}" if sub_name else ""))[:120]
        tr_fallback = re.sub(r"^Transformer\b", "Trafo", en_t, flags=re.IGNORECASE)
        tr_t = (explicit_tr or tr_fallback)[:120]
        return (ar_t, tr_t, en_t)

    # src == "tr"
    tr_t = explicit_tr or full_primary
    en_fallback = re.sub(r"^Trafo\b", "Transformer", tr_t, flags=re.IGNORECASE)
    en_t = (explicit_en or en_fallback)[:120]
    ar_t = (explicit_ar or f"محول {tr_num}" + (f" - {sub_name}" if sub_name else ""))[:120]
    return (ar_t, tr_t, en_t)


def _tr_names_file_v105(uploads_dir: Path | None) -> Path | None:
    if uploads_dir is None:
        return None
    proj_root = Path(uploads_dir).resolve().parent
    inst_dir = proj_root / "instance"
    inst_dir.mkdir(parents=True, exist_ok=True)
    return inst_dir / "transformer_names_v105.json"


def load_custom_tr_names_v105(uploads_dir: Path | None) -> dict[str, dict[str, str]]:
    fp = _tr_names_file_v105(uploads_dir)
    if fp is None or not fp.is_file():
        return {}
    try:
        import json as _json
        raw = _json.loads(fp.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            return {
                str(k): dict(v)
                for k, v in raw.items()
                if str(k) in ("1", "2", "3", "4", "5", "6") and isinstance(v, dict)
            }
    except Exception:
        pass
    return {}


def save_custom_tr_names_v105(uploads_dir: Path | None, data: dict[str, dict[str, str]]) -> None:
    fp = _tr_names_file_v105(uploads_dir)
    if fp is None:
        return
    import json as _json
    tmp = fp.with_suffix(".json.tmp")
    tmp.write_text(_json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(fp)


def sync_transformer_names_v105(db_session: Any, uploads_dir: Path | None = None) -> list[Any]:
    """Synchronize trilingual transformer names across SQLite TransformerRoomMap, JSON store, and TR_SCHEMATIC_TITLES."""
    from app.models.operations_extended import TransformerRoomMap
    from app.services import lineage as _lin
    from app.services.operations import ensure_transformer_rooms

    rooms = ensure_transformer_rooms(db_session)
    by_num = {int(r.room_number): r for r in rooms}
    saved_custom = load_custom_tr_names_v105(uploads_dir)
    dirty_db = False
    dirty_json = False

    for num in range(1, 7):
        rm = by_num.get(num)
        def_ar, def_tr, def_en = DEFAULT_TR_TITLES_V106[num]
        cust = saved_custom.get(str(num))
        if isinstance(cust, dict) and str(cust.get("title_ar") or "").strip():
            ar_t = str(cust.get("title_ar") or "").strip()[:120]
            raw_en = str(cust.get("title_en") or "").strip()
            raw_tr = str(cust.get("title_tr") or "").strip()

            # Heal v105 records where EN/TR contained Arabic text or stale v85 default when AR changed!
            m_ar, s_ar = _split_tr_title_parts_v106(ar_t, num)
            _, auto_tr, auto_en = auto_build_trilingual_tr_titles_v106(num, m_ar, s_ar, source_lang="ar")
            en_stale = (not raw_en) or _has_arabic_chars_v106(raw_en) or (raw_en in _LEGACY_V85_EN_TITLES and ar_t != def_ar)
            tr_stale = (not raw_tr) or _has_arabic_chars_v106(raw_tr)
            en_t = auto_en if en_stale else raw_en[:120]
            tr_t = auto_tr if tr_stale else raw_tr[:120]

            if en_t != raw_en or tr_t != raw_tr:
                cust["title_en"] = en_t
                cust["title_tr"] = tr_t
                saved_custom[str(num)] = cust
                dirty_json = True

            if rm is not None and (rm.title_ar != ar_t or rm.title_en != en_t or rm.title_tr != tr_t):
                rm.title_ar = ar_t
                rm.title_en = en_t
                rm.title_tr = tr_t
                dirty_db = True
            _lin.TR_SCHEMATIC_TITLES[num] = (ar_t, tr_t, en_t)
            TR_SCHEMATIC_TITLES[num] = (ar_t, tr_t, en_t)
        elif rm is not None:
            cur_ar = str(rm.title_ar or "").strip()
            cur_en = str(rm.title_en or "").strip()
            cur_tr = str(rm.title_tr or "").strip()
            if not cur_ar or cur_ar == f"غرفة محول {num}" or cur_ar == def_ar:
                if rm.title_ar != def_ar or rm.title_en != def_en or rm.title_tr != def_tr:
                    rm.title_ar = def_ar
                    rm.title_en = def_en
                    rm.title_tr = def_tr
                    dirty_db = True
            elif cur_en in _LEGACY_V85_EN_TITLES or _has_arabic_chars_v106(cur_en) or cur_en == f"Transformer Room {num}":
                m_ar, s_ar = _split_tr_title_parts_v106(cur_ar, num)
                _, auto_tr, auto_en = auto_build_trilingual_tr_titles_v106(num, m_ar, s_ar, source_lang="ar")
                rm.title_en = auto_en
                if _has_arabic_chars_v106(cur_tr) or cur_tr == f"Trafo Odasi {num}":
                    rm.title_tr = auto_tr
                dirty_db = True
            _lin.TR_SCHEMATIC_TITLES[num] = (rm.title_ar, rm.title_tr, rm.title_en)
            TR_SCHEMATIC_TITLES[num] = (rm.title_ar, rm.title_tr, rm.title_en)

    if dirty_json:
        try:
            save_custom_tr_names_v105(uploads_dir, saved_custom)
        except Exception:
            pass
    if dirty_db:
        try:
            db_session.commit()
        except Exception:
            db_session.rollback()
    return [by_num[n] for n in range(1, 7) if n in by_num]


TYPE_OPT_1_MAIN = "لوحة رئيسية للمحول"
TYPE_OPT_2_DIST_IN = "لوحة توزيع داخل غرفة المحول"
TYPE_OPT_3_DIST_OUT = "لوحة توزيع خارج غرفة المحول"
TYPE_OPT_4_SUB = "لوحة فرعية"

# Allowed parent level_keys for each option (ordered by primary recommended parent first!)
ALLOWED_PARENT_LEVEL_KEYS_V91: dict[str, tuple[str, ...]] = {
    "for_dist_in": ("main_tr", "dist_in"),
    "for_dist_out": ("main_tr", "dist_in", "dist_out"),
    "for_sub": ("dist_out", "dist_in", "main_tr", "sub"),
    "for_other": ("sub", "dist_out", "dist_in", "main_tr", "other"),
    # Backward-compatible group aliases
    "main_tr": ("main_tr",),
    "dist": ("dist_out", "dist_in"),
    "sub": ("sub", "dist_out", "dist_in"),
}

PANEL_TYPE_CATALOG_V86 = [
    {
        "option_num": 1,
        "key": "main_tr",
        "label_ar": TYPE_OPT_1_MAIN,
        "requires_parent_group": None,
        "requires_parent_label_ar": None,
        "code_prefix": "MDP",
    },
    {
        "option_num": 2,
        "key": "dist_in",
        "label_ar": TYPE_OPT_2_DIST_IN,
        "requires_parent_group": "for_dist_in",
        "requires_parent_label_ar": "اللوحة الرئيسية للمحول (أو لوحة توزيع المحول)",
        "code_prefix": "DIN",
    },
    {
        "option_num": 3,
        "key": "dist_out",
        "label_ar": TYPE_OPT_3_DIST_OUT,
        "requires_parent_group": "for_dist_out",
        "requires_parent_label_ar": "لوحة المحول الرئيسية أو لوحة توزيع",
        "code_prefix": "ODP",
    },
    {
        "option_num": 4,
        "key": "sub",
        "label_ar": TYPE_OPT_4_SUB,
        "requires_parent_group": "for_sub",
        "requires_parent_label_ar": "لوحة توزيع (خارج أو داخل غرفة المحول)",
        "code_prefix": "SDP",
    },
    {
        "option_num": 5,
        "key": "other",
        "label_ar": "أخرى (كتابة نوع اللوحة)",
        "requires_parent_group": "for_other",
        "requires_parent_label_ar": "لوحة فرعية أو لوحة توزيع مغذية",
        "code_prefix": "PNL",
    },
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _norm_ar(text: str | None) -> str:
    s = str(text or "").strip().lower()
    if not s:
        return ""
    s = re.sub(r"[أإآ]", "ا", s)
    s = s.replace("ة", "ه").replace("ى", "ي")
    s = re.sub(r"\s+", " ", s)
    return s


def classify_panel_level_v86(panel_obj: Any) -> dict[str, str]:
    """Return {'level_key': ..., 'level_group': ...} across v85/v86/v87/v88/v70(MDB/ODP) panels."""
    sp = getattr(panel_obj, "stage_photos", None)
    if isinstance(sp, dict):
        # Honor v88 role tag if present ('tr_dist', 'out_dist', 'sub', 'ups', 'ats', 'other')
        role88 = str(sp.get("hierarchy_role_v88") or "").strip().lower()
        if role88 == "tr_dist":
            return {"level_key": "main_tr", "level_group": "main_tr"}
        if role88 == "out_dist":
            return {"level_key": "dist_out", "level_group": "dist"}
        if role88 == "sub":
            return {"level_key": "sub", "level_group": "sub"}
        if role88 in ("ats", "ups"):
            return {"level_key": "dist_out", "level_group": "dist"}

        explicit_lvl = str(sp.get("hierarchy_level_v86") or "").strip().lower()
        if explicit_lvl == "main_tr":
            return {"level_key": "main_tr", "level_group": "main_tr"}
        if explicit_lvl == "dist_in":
            return {"level_key": "dist_in", "level_group": "dist"}
        if explicit_lvl == "dist_out":
            return {"level_key": "dist_out", "level_group": "dist"}
        if explicit_lvl == "sub":
            return {"level_key": "sub", "level_group": "sub"}
        if explicit_lvl == "other":
            return {"level_key": "other", "level_group": "other"}

    raw_pt = str(getattr(panel_obj, "panel_type", "") or "").strip()
    n_pt = _norm_ar(raw_pt)
    p_code_up = str(getattr(panel_obj, "panel_code", "") or "").strip().upper()
    fed_from = str(getattr(panel_obj, "fed_from_panel_code", "") or "").strip().upper()

    # 1. Check Outside Distribution BEFORE generic 'توزيع المحول' so 'لوحة توزيع خارج غرفة توزيع المحول' matches dist_out!
    if (
        n_pt in ("distribution", "odp", "dout", "smdb")
        or ("خارج غرفه" in n_pt)
        or ("خارج الغرفه" in n_pt)
        or ("توزيع خارجيه" in n_pt)
        or ("تغذيه خارج" in n_pt)
        or "-ODP-" in p_code_up
        or p_code_up.startswith("ODP")
        or "-DOUT-" in p_code_up
    ):
        return {"level_key": "dist_out", "level_group": "dist"}

    # 2. Check Inside TR Room Distribution ('لوحة توزيع داخل غرفة المحول' / 'داخل غرفة لوحة المحول')
    if (
        ("داخل غرفه" in n_pt)
        or ("في غرفه" in n_pt)
        or ("داخل الغرفه" in n_pt)
        or "-DIN-" in p_code_up
    ):
        return {"level_key": "dist_in", "level_group": "dist"}

    # 3. Check Main Transformer Panel ('لوحة رئيسية للمحول' / 'لوحة توزيع المحول' / 'MDB' / 'MDP' / ROOT)
    if (
        n_pt in (
            "main",
            "mdb",
            "mdp",
            "emdb",
            _norm_ar("لوحة رئيسية للمحول"),
            _norm_ar("لوحة عمومي المحول"),
            _norm_ar("لوحة توزيع المحول"),
            _norm_ar("توزيع رئيسية"),
            _norm_ar("لوحة رئيسية"),
        )
        or ("عمومي المحول" in raw_pt)
        or ("رئيسيه للمحول" in n_pt)
        or ("توزيع المحول" in n_pt)
        or "-MDP-" in p_code_up
        or p_code_up.startswith("MDB")
        or p_code_up.startswith("MDP")
    ):
        return {"level_key": "main_tr", "level_group": "main_tr"}

    # 4. Check Sub-Panel ('لوحة فرعية' / 'SDP' / 'DB')
    if (
        n_pt in ("sub", "sdp", "db", _norm_ar("لوحة فرعية"), _norm_ar("توزيع فرعية"))
        or ("فرعيه" in n_pt)
        or ("فرعي" in n_pt)
        or "-SDP-" in p_code_up
        or "-SUB-" in p_code_up
    ):
        return {"level_key": "sub", "level_group": "sub"}

    # 5. Generic 'لوحة توزيع' / 'ATS' / 'UPS' -> treat as distribution ('dist_out') so sub-panels can link to it
    if ("توزيع" in n_pt) or ("ats" in n_pt) or ("ups" in n_pt) or ("تبادل" in n_pt):
        if not fed_from or fed_from == "TR":
            return {"level_key": "main_tr", "level_group": "main_tr"}
        return {"level_key": "dist_out", "level_group": "dist"}

    if not fed_from or fed_from == "TR":
        return {"level_key": "main_tr", "level_group": "main_tr"}

    return {"level_key": "other", "level_group": "other"}


def _extract_breaker_code_prefix(feeder_breaker_info: str | None) -> str:
    raw = str(feeder_breaker_info or "").strip()
    if not raw:
        return ""
    for sep in ("/", "|", ":", "(", "—"):
        if sep in raw:
            raw = raw.split(sep, 1)[0].strip()
    return raw.strip()


def _parse_breaker_target_codes(brk: dict[str, Any]) -> list[str]:
    codes: list[str] = []
    raw_list = brk.get("target_panel_codes")
    if isinstance(raw_list, list):
        for item in raw_list:
            c = str(item or "").strip()
            if c and c.lower() not in ("none", "null", "undefined") and c not in codes:
                codes.append(c)
    raw_single = str(brk.get("target_panel_code") or "").strip()
    if raw_single and raw_single.lower() not in ("none", "null", "undefined"):
        for part in re.split(r"[,،;|]+", raw_single):
            c = part.strip()
            if c and c not in codes:
                codes.append(c)
    return codes


def get_enriched_parent_breakers_v86(
    parent_panel: ElectricalPanel,
    all_tr_panels: list[ElectricalPanel],
) -> list[dict[str, Any]]:
    by_code = {str(p.panel_code).strip().upper(): p for p in all_tr_panels if getattr(p, "panel_code", None)}
    parent_code_up = str(parent_panel.panel_code or "").strip().upper()

    live_children_by_bcode: dict[str, list[ElectricalPanel]] = {}
    for cand in all_tr_panels:
        if cand.id == parent_panel.id:
            continue
        sp_c = cand.stage_photos if isinstance(cand.stage_photos, dict) else {}
        if sp_c.get("is_archived"):
            continue
        fed_up = str(extract_clean_panel_code(cand.fed_from_panel_code) or "").strip().upper()
        if fed_up != parent_code_up:
            continue
        bcode = str(sp_c.get("parent_breaker_code_v86") or "").strip()
        if not bcode:
            bcode = _extract_breaker_code_prefix(cand.feeder_breaker_info)
        if bcode:
            live_children_by_bcode.setdefault(bcode.upper(), []).append(cand)

    raw_breakers = parent_panel.outgoing_breakers if isinstance(parent_panel.outgoing_breakers, list) else []
    enriched_list: list[dict[str, Any]] = []
    for idx, b in enumerate(raw_breakers):
        if not isinstance(b, dict):
            continue
        code = str(b.get("code") or f"Q-{idx + 1}").strip()
        if not code:
            continue
        rating = str(b.get("rating") or "").strip()
        label = str(b.get("label") or "").strip()
        cable = str(b.get("cable") or "").strip()
        is_spare = bool(b.get("is_spare", False))

        merged_codes: list[str] = []
        for c in _parse_breaker_target_codes(b):
            c_up = c.upper()
            if c_up in by_code and not bool((by_code[c_up].stage_photos or {}).get("is_archived")):
                real_c = by_code[c_up].panel_code
                if real_c not in merged_codes:
                    merged_codes.append(real_c)
        for ch_ep in live_children_by_bcode.get(code.upper(), []):
            if ch_ep.panel_code not in merged_codes:
                merged_codes.append(ch_ep.panel_code)

        connected_panels_info = []
        for mc in merged_codes:
            ep_obj = by_code.get(mc.upper())
            connected_panels_info.append({
                "panel_code": mc,
                "name": ep_obj.name if ep_obj else mc,
                "panel_type": ep_obj.panel_type if ep_obj else "",
            })

        formatted_feeder = f"{code} / {rating}" if rating else code
        enriched_list.append({
            "index": idx,
            "code": code,
            "rating": rating,
            "label": label,
            "cable": cable,
            "is_spare": is_spare and len(merged_codes) == 0,
            "formatted_feeder_info": formatted_feeder[:120],
            "target_panel_codes": merged_codes,
            "connected_count": len(merged_codes),
            "connected_panels": connected_panels_info,
        })
    return enriched_list


def attach_panel_to_parent_breaker_v86(
    parent_panel: ElectricalPanel,
    breaker_code: str,
    child_panel_code: str,
    all_tr_panels: list[ElectricalPanel] | None = None,
) -> dict[str, Any] | None:
    target_bcode = str(breaker_code or "").strip().upper()
    child_clean = str(child_panel_code or "").strip()
    if not target_bcode or not child_clean:
        return None

    valid_existing_up: set[str] | None = None
    if all_tr_panels is not None:
        valid_existing_up = {
            str(p.panel_code).strip().upper()
            for p in all_tr_panels
            if getattr(p, "panel_code", None) and not bool((p.stage_photos or {}).get("is_archived"))
        }
        valid_existing_up.add(child_clean.upper())

    raw_list = list(parent_panel.outgoing_breakers or []) if isinstance(parent_panel.outgoing_breakers, list) else []
    matched_brk: dict[str, Any] | None = None

    for idx, item in enumerate(raw_list):
        if not isinstance(item, dict):
            continue
        c = str(item.get("code") or f"Q-{idx + 1}").strip()
        if c.upper() == target_bcode:
            updated = dict(item)
            cur_codes = _parse_breaker_target_codes(updated)
            if valid_existing_up is not None:
                cur_codes = [x for x in cur_codes if x.upper() in valid_existing_up]
            if not any(x.upper() == child_clean.upper() for x in cur_codes):
                cur_codes.append(child_clean)
            updated["target_panel_codes"] = cur_codes
            updated["target_panel_code"] = " ، ".join(cur_codes) if cur_codes else None
            updated["is_spare"] = False
            raw_list[idx] = updated
            matched_brk = updated
            break

    if matched_brk is not None:
        parent_panel.outgoing_breakers = raw_list
        flag_modified(parent_panel, "outgoing_breakers")
    return matched_brk


def detach_panel_from_all_breakers_v86(db_session: Any, deleted_panel_code: str) -> None:
    clean_del = str(deleted_panel_code or "").strip().upper()
    if not clean_del:
        return
    panels = db_session.query(ElectricalPanel).all()
    for ep in panels:
        raw_list = ep.outgoing_breakers if isinstance(ep.outgoing_breakers, list) else []
        if not raw_list:
            continue
        changed = False
        new_list = []
        for item in raw_list:
            if not isinstance(item, dict):
                new_list.append(item)
                continue
            codes = _parse_breaker_target_codes(item)
            filtered = [c for c in codes if c.upper() != clean_del]
            if len(filtered) != len(codes):
                upd = dict(item)
                upd["target_panel_codes"] = filtered
                upd["target_panel_code"] = " ، ".join(filtered) if filtered else None
                new_list.append(upd)
                changed = True
            else:
                new_list.append(item)
        if changed:
            ep.outgoing_breakers = new_list
            flag_modified(ep, "outgoing_breakers")


def _build_upstream_panel_chain_v86(
    parent_panel: ElectricalPanel | None,
    by_code: dict[str, ElectricalPanel],
    tr_num: int,
    busbar_label: str = "",
) -> list[dict[str, Any]]:
    tr_title = TR_SCHEMATIC_TITLES.get(int(tr_num), (f"محول {tr_num}", "", ""))[0]
    root_node = {
        "kind": "tr",
        "code": f"TR {int(tr_num)}",
        "display_code": f"TR {int(tr_num)}",
        "name": f"البسبار الرئيسي — {tr_title}",
        "busbar_label": busbar_label,
        "amp": "",
    }
    if parent_panel is None:
        return [root_node]

    rev_panels: list[dict[str, Any]] = []
    cur: ElectricalPanel | None = parent_panel
    seen: set[str] = set()
    while cur is not None and cur.panel_code.upper() not in seen:
        seen.add(cur.panel_code.upper())
        rev_panels.append({
            "kind": "panel",
            "code": cur.panel_code,
            "display_code": cur.panel_code,
            "name": cur.name or cur.panel_code,
            "panel_type": cur.panel_type,
            "amp": str(cur.feeder_breaker_info or cur.main_breaker_rating or "").strip(),
        })
        next_code = extract_clean_panel_code(cur.fed_from_panel_code)
        cur = by_code.get(next_code.upper()) if next_code else None

    rev_panels.reverse()
    return [root_node] + rev_panels


def _normalize_new_outgoing_breakers_v86(raw_list: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_list, list):
        return []
    cleaned: list[dict[str, Any]] = []
    seen_codes: set[str] = set()
    for idx, item in enumerate(raw_list):
        if not isinstance(item, dict):
            continue
        code = str(item.get("code") or "").strip()
        rating = str(item.get("rating") or "").strip()
        label = str(item.get("label") or "").strip()
        if not code and not rating and not label:
            continue
        if not code:
            code = f"-Q{idx + 1}"
        if code.upper() in seen_codes:
            continue
        seen_codes.add(code.upper())
        if not rating:
            rating = "MCCB"
        is_spare = bool(item.get("is_spare", False)) or ("احتياطي" in label or "فارغ" in label)
        if not label:
            label = "احتياطي (Spare)" if is_spare else f"خروج فرعي {code}"
        t_codes = _parse_breaker_target_codes(item)
        cleaned.append({
            "code": code[:32],
            "rating": rating[:64],
            "label": label[:120],
            "cable": str(item.get("cable") or "").strip()[:64],
            "notes": str(item.get("notes") or "").strip()[:160],
            "is_spare": is_spare and len(t_codes) == 0,
            "target_panel_codes": t_codes,
            "target_panel_code": " ، ".join(t_codes) if t_codes else None,
            "media_id": str(item.get("media_id") or "").strip(),
            "inline_src": str(item.get("inline_src") or "").strip(),
        })
    return cleaned


def _suggest_next_code_v86(existing_codes_upper: set[str], tr_num: int, prefix: str) -> str:
    seq = 1
    while seq < 999:
        cand = f"TR{int(tr_num)}-{prefix}-{seq:02d}"
        if cand.upper() not in existing_codes_upper:
            return cand
        seq += 1
    return f"TR{int(tr_num)}-{prefix}"


def _actor_can_create_panel_on_tr(db_session: Any, actor: Any, tr_num: int) -> tuple[bool, str]:
    if actor is None:
        return (False, "unauthenticated")
    if getattr(actor, "role", "") == "admin":
        return (True, "ok")
    if getattr(actor, "role", "") == "visitor":
        return (False, "visitor_read_only")
    ok_c, rsn_c = authorize_action(actor, "create_panel", target_panel={"transformer_number": str(tr_num)})
    if ok_c:
        return (True, "ok")
    ok_a, rsn_a = authorize_action(actor, "add_panel", target_panel={"transformer_number": str(tr_num)})
    if ok_a:
        return (True, "ok")
    return (False, rsn_c or rsn_a or "permission_denied")


def _heal_unassigned_panel_transformers_v87(uploads_dir: Path, db_session: Any, panels: list[ElectricalPanel]) -> None:
    """Auto-detect & persist transformer_number for existing panels linked in tr_<N>.json or paths."""
    healed = False
    detect_fn = getattr(_ftl65, "_detect_panel_tr_from_saved_diagrams_or_paths", None)
    if not callable(detect_fn):
        return
    for p in panels:
        if getattr(p, "transformer_number", None) is None:
            try:
                det = detect_fn(uploads_dir, p)
                if det in (1, 2, 3, 4, 5, 6):
                    p.transformer_number = int(det)
                    healed = True
            except Exception:
                pass
    if healed:
        try:
            db_session.commit()
        except Exception:
            db_session.rollback()


def build_tr_hierarchy_options_payload_v86(
    uploads_dir: Path,
    db_session: Any,
    actor: Any,
    requested_tr: int | None = None,
) -> dict[str, Any]:
    all_panels = db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()
    _heal_unassigned_panel_transformers_v87(uploads_dir, db_session, all_panels)
    all_codes_up = {str(p.panel_code).strip().upper() for p in all_panels if p.panel_code}

    auth_trs: list[int] = []
    for tn in range(1, 7):
        ok_tr, _ = _actor_can_create_panel_on_tr(db_session, actor, tn)
        if ok_tr:
            auth_trs.append(tn)

    saved_lookups = load_saved_lookups()
    tr_map: dict[str, Any] = {}
    target_trs = [int(requested_tr)] if (requested_tr in (1, 2, 3, 4, 5, 6)) else [1, 2, 3, 4, 5, 6]

    for tn in target_trs:
        tr_panels = [
            p for p in all_panels
            if p.transformer_number == tn and not bool((p.stage_photos or {}).get("is_archived"))
        ]
        by_code = {str(p.panel_code).strip().upper(): p for p in tr_panels if p.panel_code}
        saved_doc = _trd.load_saved_tr_layout(uploads_dir, tn)
        busbar_lbl = str(saved_doc.get("busbar_label") or "").strip()

        by_level_key: dict[str, list[dict[str, Any]]] = {
            "main_tr": [],
            "dist_in": [],
            "dist_out": [],
            "sub": [],
            "other": [],
        }
        for ep in tr_panels:
            cls = classify_panel_level_v86(ep)
            lkey = cls["level_key"]
            grp = cls["level_group"]
            chain = _build_upstream_panel_chain_v86(ep, by_code, tn, busbar_lbl)
            breakers = get_enriched_parent_breakers_v86(ep, tr_panels)
            by_level_key.setdefault(lkey, []).append({
                "panel_code": ep.panel_code,
                "name": ep.name,
                "panel_type": ep.panel_type,
                "level_key": lkey,
                "level_group": grp,
                "department": ep.department or "",
                "hall": ep.hall or "",
                "floor": ep.floor or "",
                "main_breaker_rating": ep.main_breaker_rating or "",
                "rated_current_a": ep.rated_current_a or "",
                "chain_from_tr": chain,
                "chain_text_ar": " ⬅ ".join(x["display_code"] for x in chain),
                "outgoing_breakers": breakers,
                "breakers_count": len(breakers),
            })

        grouped_parents: dict[str, list[dict[str, Any]]] = {}
        for grp_name, allowed_lkeys in ALLOWED_PARENT_LEVEL_KEYS_V91.items():
            merged_grp: list[dict[str, Any]] = []
            for lk in allowed_lkeys:
                merged_grp.extend(by_level_key.get(lk, []))
            grouped_parents[grp_name] = merged_grp
        grouped_parents["other"] = list(by_level_key.get("other", []))

        type_options_out = []
        for spec in PANEL_TYPE_CATALOG_V86:
            req_grp = spec["requires_parent_group"]
            if req_grp is None:
                unlocked = True
                elig_list = []
                lock_msg = ""
            else:
                elig_list = grouped_parents.get(req_grp, [])
                unlocked = len(elig_list) > 0
                lock_msg = (
                    ""
                    if unlocked
                    else f"لا يمكن إنشاء «{spec['label_ar']}» على محول {tn} إلا بعد تسجيل «{spec['requires_parent_label_ar']}» أولاً على نفس المحول."
                )
            type_options_out.append({
                **spec,
                "unlocked": unlocked,
                "eligible_parents_count": len(elig_list),
                "eligible_parents_with_breakers_count": sum(1 for x in elig_list if x["breakers_count"] > 0),
                "lock_reason_ar": lock_msg,
                "suggested_code": _suggest_next_code_v86(all_codes_up, tn, spec["code_prefix"]),
            })

        try:
            sync_transformer_names_v105(db_session, uploads_dir)
        except Exception:
            pass
        tr_titles = TR_SCHEMATIC_TITLES.get(tn, DEFAULT_TR_TITLES_V106.get(tn, (f"محول {tn}", f"Trafo {tn}", f"Transformer {tn}")))
        _short_ar, _sub_ar = _split_tr_title_parts_v106(tr_titles[0], tn)
        tr_map[str(tn)] = {
            "tr_num": tn,
            "label_short_ar": _short_ar,
            "sub_ar": _sub_ar,
            "title_ar": tr_titles[0],
            "title_tr": tr_titles[1],
            "title_en": tr_titles[2],
            "authorized": tn in auth_trs,
            "total_panels": len(tr_panels),
            "counts_by_group": {k: len(v) for k, v in grouped_parents.items()},
            "type_options": type_options_out,
            "parents_by_group": grouped_parents,
        }

    return {
        "ok": True,
        "authorized_transformers": auth_trs,
        "transformers": tr_map,
        "saved_lookups": saved_lookups,
    }


def register_v86_panel_hierarchy_routes(api_bp: Any, _db: Any, _actor: Any, _uploads_dir: Any) -> None:
    if getattr(api_bp, "_jade_v86_panel_hierarchy_registered", False):
        return
    api_bp._jade_v86_panel_hierarchy_registered = True
    try:
        from app.services.rbac_enforcer_v101 import register_v101_rbac_enforcer
        register_v101_rbac_enforcer(api_bp, _db, _actor)
    except Exception:
        pass
    try:
        from app.services.ops_notifications_v87 import register_v87_ops_notifications_routes
        register_v87_ops_notifications_routes(api_bp, _db, _actor)
    except Exception:
        pass
    try:
        from app.services.panel_logs_v94 import register_v94_panel_logs_hooks
        register_v94_panel_logs_hooks(api_bp, _db, _actor)
    except Exception:
        pass

    _v106_tr_names_booted = {"done": False}

    @api_bp.before_app_request
    def _ensure_v106_custom_tr_names_loaded():
        if _v106_tr_names_booted["done"]:
            return None
        path = (request.path or "").rstrip("/")
        if path.startswith("/api/transformers") or path.startswith("/api/panels"):
            try:
                sync_transformer_names_v105(_db(), _uploads_dir())
                _v106_tr_names_booted["done"] = True
            except Exception:
                pass
        return None

    @api_bp.post("/admin/transformers/<int:room_number>/rename-v105")
    def admin_rename_transformer_v105(room_number: int):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if str(getattr(actor, "role", "") or "").strip().lower() != "admin":
            return (
                jsonify({
                    "ok": False,
                    "error": "admin_only",
                    "message": "تعديل اسم المحول متاح لحساب الأدمن فقط",
                }),
                403,
            )
        if not (1 <= int(room_number) <= 6):
            return (jsonify({"ok": False, "error": "رقم المحول يجب أن يكون بين 1 و 6"}), 400)

        from app.models.operations_extended import TransformerRoomMap
        from app.services import lineage as _lin

        uploads_dir = _uploads_dir()
        sync_transformer_names_v105(db, uploads_dir)
        room = db.get(TransformerRoomMap, int(room_number))
        if room is None:
            return (jsonify({"ok": False, "error": "المحول غير موجود"}), 404)

        old_title_ar = str(room.title_ar or "")
        body = read_json_body_safe_v87()
        saved_map = load_custom_tr_names_v105(uploads_dir)

        if bool(body.get("reset_default")):
            ar_t, tr_t, en_t = DEFAULT_TR_TITLES_V106[int(room_number)]
            saved_map.pop(str(int(room_number)), None)
            is_custom = False
        else:
            src_lang = str(body.get("source_lang") or "ar").strip().lower()
            if src_lang not in ("ar", "en", "tr"):
                src_lang = "ar"
            main_name = str(body.get("main_name") or "").strip()
            sub_name = str(body.get("sub_name") or "").strip()
            raw_title_ar = str(body.get("title_ar") or "").strip()

            if not main_name and raw_title_ar:
                main_name, auto_s = _split_tr_title_parts_v106(raw_title_ar, int(room_number))
                if not sub_name:
                    sub_name = auto_s

            if not main_name:
                return (jsonify({"ok": False, "error": "يرجى كتابة الاسم الرئيسي للمحول"}), 400)
            if len(main_name) > 80 or len(sub_name) > 80:
                return (jsonify({"ok": False, "error": "الاسم طويل جداً (الحد الأقصى 80 حرفاً)"}), 400)

            in_ar = str(body.get("title_ar") or "").strip()
            in_en = str(body.get("title_en") or "").strip()
            in_tr = str(body.get("title_tr") or "").strip()

            ar_t, tr_t, en_t = auto_build_trilingual_tr_titles_v106(
                int(room_number),
                main_name,
                sub_name,
                source_lang=src_lang,
                explicit_ar=in_ar,
                explicit_en=in_en,
                explicit_tr=in_tr,
            )

            saved_map[str(int(room_number))] = {
                "title_ar": ar_t,
                "title_en": en_t,
                "title_tr": tr_t,
                "main_name": main_name[:80],
                "sub_name": sub_name[:80],
                "updated_at": _now_iso(),
                "updated_by_user_id": str(getattr(actor, "user_id", "") or ""),
            }
            is_custom = True

        save_custom_tr_names_v105(uploads_dir, saved_map)
        room.title_ar = ar_t
        room.title_en = en_t
        room.title_tr = tr_t
        room.updated_by_user_id = getattr(actor, "user_id", None)

        _lin.TR_SCHEMATIC_TITLES[int(room_number)] = (ar_t, tr_t, en_t)
        TR_SCHEMATIC_TITLES[int(room_number)] = (ar_t, tr_t, en_t)

        try:
            db.add(
                OperationalAuditLog(
                    actor_user_id=getattr(actor, "user_id", None),
                    action="rename_transformer",
                    entity_type="transformer",
                    entity_id=f"TR-{int(room_number)}",
                    details={
                        "room_number": int(room_number),
                        "old_title_ar": old_title_ar,
                        "new_title_ar": ar_t,
                        "new_title_en": en_t,
                        "new_title_tr": tr_t,
                        "is_custom": is_custom,
                    },
                )
            )
        except Exception:
            pass
        db.commit()

        try:
            _ftl65.cascade_sync_all_panels_paths_v92(db, uploads_dir=uploads_dir, target_tr=int(room_number))
        except Exception:
            pass

        all_rooms = sync_transformer_names_v105(db, uploads_dir)
        return (
            jsonify({
                "ok": True,
                "room_number": int(room_number),
                "is_custom": is_custom,
                "transformer": {
                    "room_number": int(room.room_number),
                    "title_ar": room.title_ar,
                    "title_tr": room.title_tr,
                    "title_en": room.title_en,
                    "has_custom_image": room.media_asset_id is not None,
                    "image_url": f"/api/transformers/{room.room_number}/image",
                    "notes": room.notes,
                },
                "transformers": [
                    {
                        "room_number": r.room_number,
                        "title_ar": r.title_ar,
                        "title_tr": r.title_tr,
                        "title_en": r.title_en,
                        "has_custom_image": r.media_asset_id is not None,
                        "image_url": f"/api/transformers/{r.room_number}/image",
                        "notes": r.notes,
                    }
                    for r in all_rooms
                ],
            }),
            200,
        )

    @api_bp.get("/panels/hierarchy-options-v86")
    def get_panel_hierarchy_options_v86():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        tr_arg = request.args.get("tr_num")
        req_tr = int(tr_arg) if (tr_arg and str(tr_arg).isdigit() and 1 <= int(tr_arg) <= 6) else None
        payload = build_tr_hierarchy_options_payload_v86(_uploads_dir(), db, actor, requested_tr=req_tr)
        return (jsonify(payload), 200)

    @api_bp.post("/panels/register-parent-breaker-v86")
    def register_parent_breaker_quick_v86():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        body = read_json_body_safe_v87()
        parent_code = str(body.get("parent_panel_code") or "").strip()
        b_code = str(body.get("code") or "").strip()
        b_rating = str(body.get("rating") or "").strip()
        b_label = str(body.get("label") or "").strip()

        if not parent_code or not b_code or not b_rating:
            return (jsonify({"ok": False, "error": "يرجى إدخال رمز القاطع وسعته (الأمبير)"}), 400)

        parent_ep = db.query(ElectricalPanel).filter_by(panel_code=parent_code).first()
        if parent_ep is None:
            return (jsonify({"ok": False, "error": "اللوحة الأم غير موجودة"}), 404)

        tr_num = int(parent_ep.transformer_number or 1)
        can_c, rsn = _actor_can_create_panel_on_tr(db, actor, tr_num)
        if not can_c:
            return (jsonify({"ok": False, "error": rsn}), 403)

        cur_list = list(parent_ep.outgoing_breakers or []) if isinstance(parent_ep.outgoing_breakers, list) else []
        if any(isinstance(x, dict) and str(x.get("code") or "").strip().upper() == b_code.upper() for x in cur_list):
            return (jsonify({"ok": False, "error": f"القاطع ({b_code}) مسجل بالفعل في اللوحة ({parent_code})"}), 409)

        new_brk = {
            "code": b_code[:32],
            "rating": b_rating[:64],
            "label": (b_label or f"خروج مغذي {b_code}")[:120],
            "cable": str(body.get("cable") or "").strip()[:64],
            "notes": "",
            "is_spare": False,
            "target_panel_codes": [],
            "target_panel_code": None,
        }
        cur_list.append(new_brk)
        parent_ep.outgoing_breakers = cur_list
        flag_modified(parent_ep, "outgoing_breakers")
        db.commit()

        tr_panels = [
            p for p in db.query(ElectricalPanel).filter_by(transformer_number=tr_num).all()
            if not bool((p.stage_photos or {}).get("is_archived"))
        ]
        enriched_brks = get_enriched_parent_breakers_v86(parent_ep, tr_panels)
        return (
            jsonify({
                "ok": True,
                "parent_panel_code": parent_ep.panel_code,
                "created_breaker_code": new_brk["code"],
                "outgoing_breakers": enriched_brks,
            }),
            201,
        )

    @api_bp.post("/panels/create-hierarchical-v86")
    def create_hierarchical_panel_v86():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err

        body = read_json_body_safe_v87()
        uploads_dir = _uploads_dir()
        _heal_unassigned_panel_transformers_v87(uploads_dir, db, db.query(ElectricalPanel).all())

        # 1. Step 1 Validation: Transformer Number (1..6)
        raw_tr = body.get("transformer_number")
        try:
            tr_num = int(str(raw_tr).strip())
        except (TypeError, ValueError):
            return (jsonify({"ok": False, "error": "يرجى اختيار رقم المحول أولاً (من محول 1 إلى محول 6)"}), 400)
        if not (1 <= tr_num <= 6):
            return (jsonify({"ok": False, "error": "رقم المحول يجب أن يكون بين 1 و 6"}), 400)

        can_create, rsn_perm = _actor_can_create_panel_on_tr(db, actor, tr_num)
        if not can_create:
            return (jsonify({"ok": False, "error": rsn_perm}), 403)

        # 2. Step 2 Validation: Panel Type Option (1..5)
        type_key = str(body.get("type_key") or "").strip().lower()
        spec = next((s for s in PANEL_TYPE_CATALOG_V86 if s["key"] == type_key), None)
        if spec is None:
            return (jsonify({"ok": False, "error": "يرجى اختيار نوع اللوحة من الخيارات الـ 5 المحددة"}), 400)

        if type_key == "other":
            custom_type_name = str(body.get("custom_panel_type") or "").strip()
            if len(custom_type_name) < 2 or len(custom_type_name) > 120:
                return (jsonify({"ok": False, "error": "يرجى كتابة نوع اللوحة عند اختيار (5 - أخرى)"}), 400)
            final_panel_type = custom_type_name
        else:
            final_panel_type = spec["label_ar"]

        # 3. Step 3 Validation: Strict Upstream Hierarchy & Pre-Registered Breaker
        tr_panels = [
            p for p in db.query(ElectricalPanel).filter_by(transformer_number=tr_num).all()
            if not bool((p.stage_photos or {}).get("is_archived"))
        ]
        by_code_tr = {str(p.panel_code).strip().upper(): p for p in tr_panels if p.panel_code}

        req_parent_grp = spec["requires_parent_group"]
        parent_ep: ElectricalPanel | None = None
        selected_breaker: dict[str, Any] | None = None
        feeder_breaker_info: str | None = None

        if req_parent_grp is not None:
            allowed_lkeys = ALLOWED_PARENT_LEVEL_KEYS_V91.get(req_parent_grp, (req_parent_grp,))
            eligible_parents = [
                p for p in tr_panels
                if classify_panel_level_v86(p)["level_key"] in allowed_lkeys
            ]
            if not eligible_parents:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"لا يمكن إنشاء «{final_panel_type}» على محول {tr_num} لعدم وجود «{spec['requires_parent_label_ar']}» مسجلة مسبقاً على هذا المحول.",
                    }),
                    400,
                )

            parent_code_in = str(body.get("parent_panel_code") or "").strip()
            if not parent_code_in:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"يرجى اختيار «{spec['requires_parent_label_ar']}» التي تتغذى منها هذه اللوحة.",
                    }),
                    400,
                )

            parent_ep = by_code_tr.get(parent_code_in.upper())
            if parent_ep is None:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"اللوحة المغذية المختارة ({parent_code_in}) غير مسجلة على محول {tr_num}.",
                    }),
                    400,
                )

            actual_lkey = classify_panel_level_v86(parent_ep)["level_key"]
            if actual_lkey not in allowed_lkeys:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"نوع اللوحة المختار يتطلب الربط على «{spec['requires_parent_label_ar']}» وليس على «{parent_ep.panel_type}».",
                    }),
                    400,
                )

            parent_breakers = get_enriched_parent_breakers_v86(parent_ep, tr_panels)
            if not parent_breakers:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"لا توجد قواطع خارجة مسجلة مسبقاً في اللوحة ({parent_ep.panel_code} — {parent_ep.name}). يرجى تسجيل القاطع أولاً.",
                    }),
                    400,
                )

            breaker_code_in = str(body.get("parent_breaker_code") or "").strip()
            if not breaker_code_in:
                return (
                    jsonify({
                        "ok": False,
                        "error": "يجب اختيار القاطع المغذي من قائمة القواطع المسجلة مسبقاً في اللوحة الأم.",
                    }),
                    400,
                )

            selected_breaker = next(
                (b for b in parent_breakers if b["code"].upper() == breaker_code_in.upper()),
                None,
            )
            if selected_breaker is None:
                return (
                    jsonify({
                        "ok": False,
                        "error": f"القاطع ({breaker_code_in}) غير موجود ضمن القواطع المسجلة مسبقاً في اللوحة ({parent_ep.panel_code}).",
                    }),
                    400,
                )

            feeder_breaker_info = selected_breaker["formatted_feeder_info"]
        else:
            feeder_breaker_info = str(body.get("main_breaker_rating") or "").strip()[:120] or None

        # 4. Panel Identity & Smart Defaults
        name = str(body.get("name") or "").strip()
        panel_code = str(body.get("panel_code") or "").strip()
        if not name:
            return (jsonify({"ok": False, "error": "يرجى كتابة اسم اللوحة"}), 400)
        if not panel_code:
            return (jsonify({"ok": False, "error": "يرجى إدخال كود اللوحة"}), 400)

        existing_any = db.query(ElectricalPanel).filter(
            ElectricalPanel.panel_code.ilike(panel_code)
        ).first()
        if existing_any is not None:
            return (jsonify({"ok": False, "error": f"كود اللوحة ({panel_code}) مستخدم بالفعل للوحة أخرى"}), 409)

        default_hall = (
            f"غرفة محول {tr_num}"
            if type_key in ("main_tr", "dist_in")
            else ((parent_ep.hall if parent_ep and parent_ep.hall else "") or f"نطاق محول {tr_num}")
        )
        default_dept = (
            (parent_ep.department if parent_ep and parent_ep.department else "")
            or TR_SCHEMATIC_TITLES.get(tr_num, (f"محول {tr_num}", "", ""))[0].split("-")[-1].strip()
            or f"محول {tr_num}"
        )
        hall = str(body.get("hall") or "").strip() or default_hall
        floor = str(body.get("floor") or "").strip() or (parent_ep.floor if parent_ep and parent_ep.floor else "الدور الأرضي")
        department = str(body.get("department") or "").strip() or default_dept
        warehouse = _clean_opt_text_v66(body.get("warehouse"))
        voltage_rating = str(body.get("voltage_rating") or "").strip() or "400 / 230 فولت"

        default_brk_rating = (
            (selected_breaker["rating"] if selected_breaker and selected_breaker.get("rating") else "")
            or ("3P / ACB / 1600A" if type_key == "main_tr" else "3P / MCCB / 250A")
        )
        main_breaker_rating = str(body.get("main_breaker_rating") or "").strip() or default_brk_rating
        rated_current_a = str(body.get("rated_current_a") or "").strip() or main_breaker_rating
        cable_desc = _clean_opt_text_v66(body.get("cable_and_description"))

        if getattr(actor, "role", "") != "admin":
            tp_chk = {
                "panel_id": panel_code,
                "department": department,
                "floor": floor,
                "hall": hall,
                "warehouse": warehouse,
                "transformer_number": str(tr_num),
            }
            ok_sc, rsn_sc = authorize_action(actor, "create_panel", target_panel=tp_chk)
            if not ok_sc:
                ok_sc2, _ = authorize_action(actor, "add_panel", target_panel=tp_chk)
                if not ok_sc2:
                    return (jsonify({"ok": False, "error": rsn_sc}), 403)

        ok_iso, iso_err = validate_feeder_isolation(
            db,
            panel_code=panel_code,
            transformer_number=tr_num,
            fed_from_panel_code=parent_ep.panel_code if parent_ep else None,
        )
        if not ok_iso:
            return (jsonify({"ok": False, "error": iso_err}), 400)

        new_outgoing = _normalize_new_outgoing_breakers_v86(body.get("outgoing_breakers"))

        in_sp = body.get("stage_photos") if isinstance(body.get("stage_photos"), dict) else {}
        sp: dict[str, Any] = dict(in_sp)
        sp["hierarchy_level_v86"] = type_key
        if parent_ep and selected_breaker:
            sp["parent_breaker_code_v86"] = selected_breaker["code"]
            sp["parent_panel_code_v86"] = parent_ep.panel_code

        count_existing = db.query(ElectricalPanel).count()
        panel_number = str(body.get("panel_number") or f"P-{count_existing + 1:03d}").strip()
        qr_value = f"JADE-QR:{panel_code}"
        approval = "approved" if getattr(actor, "role", "") == "admin" else "pending"

        new_panel = ElectricalPanel(
            panel_number=panel_number,
            panel_code=panel_code,
            qr_code_value=qr_value,
            name=name,
            panel_type=final_panel_type,
            transformer_number=tr_num,
            fed_from_panel_code=parent_ep.panel_code if parent_ep else None,
            feeder_breaker_info=feeder_breaker_info,
            rated_current_a=rated_current_a,
            outgoing_breakers=new_outgoing,
            feeder_photo_table=[],
            earthing_pit_data=body.get("earthing_pit_data") if isinstance(body.get("earthing_pit_data"), dict) else {"description": "", "photos": []},
            department=department,
            floor=floor,
            hall=hall,
            warehouse=warehouse,
            voltage_rating=voltage_rating,
            main_breaker_rating=main_breaker_rating,
            sub_breakers_summary=_clean_opt_text_v66(body.get("sub_breakers_summary")),
            cable_and_description=cable_desc,
            stage_photos=sp,
            approval_status=approval,
            created_by_user_id=actor.user_id,
            approved_by_user_id=actor.user_id if approval == "approved" else None,
        )
        # v104: Leave sp["panel_thresholds_v87"] unset until manually customized so thresholds dynamically track Main Breaker edits
        sp.pop("panel_thresholds_v87", None)
        new_panel.stage_photos = sp

        db.add(new_panel)
        db.flush()

        # 5. Multi-Panel Shared Breaker Link
        shared_siblings: list[str] = []
        if parent_ep is not None and selected_breaker is not None:
            updated_brk = attach_panel_to_parent_breaker_v86(
                parent_ep,
                selected_breaker["code"],
                new_panel.panel_code,
                all_tr_panels=tr_panels + [new_panel],
            )
            if isinstance(updated_brk, dict):
                shared_siblings = list(updated_brk.get("target_panel_codes") or [])

        # 6. Build Automatic Complete Multi-Hop Feeder Path all the way back to Transformer
        saved_doc = _trd.load_saved_tr_layout(uploads_dir, tr_num)
        busbar_lbl = str(saved_doc.get("busbar_label") or "").strip()

        chain_up_to_parent = _build_upstream_panel_chain_v86(parent_ep, by_code_tr, tr_num, busbar_lbl)
        full_chain_tr_to_load = list(chain_up_to_parent) + [
            {
                "kind": "panel",
                "code": new_panel.panel_code,
                "display_code": new_panel.panel_code,
                "name": new_panel.name,
                "panel_type": new_panel.panel_type,
                "amp": feeder_breaker_info or main_breaker_rating,
            }
        ]
        chain_text_tr_to_load = " ⬅ ".join(x["display_code"] for x in full_chain_tr_to_load)
        parent_code_for_tree = parent_ep.panel_code if parent_ep is not None else "TR"
        parent_display = (
            f"{parent_ep.panel_code} ({parent_ep.name})"
            if parent_ep is not None
            else f"البسبار الرئيسي لمحول TR {tr_num}"
        )

        tree_link = {
            "linked": True,
            "tr_num": tr_num,
            "parent_code": parent_code_for_tree,
            "parent_display": parent_display,
            "parent_breaker_code": selected_breaker["code"] if selected_breaker else "",
            "branch_amp": feeder_breaker_info or main_breaker_rating,
            "chain": full_chain_tr_to_load,
            "chain_text": chain_text_tr_to_load,
            "updated_at": _now_iso(),
        }

        auto_steps_load_to_tr = _ftl65._build_auto_steps_from_chain(
            db,
            chain_up_to_parent,
            new_panel,
            feeder_breaker_info or "",
        )
        path_name = (
            f"مسار رئيسي مباشر: محول {tr_num}"
            if parent_ep is None
            else f"مسار رئيسي تلقائي: محول {tr_num} ⬅ {parent_ep.panel_code} [{selected_breaker['code'] if selected_breaker else ''}]"
        )
        shared_note = ""
        if len(shared_siblings) > 1 and selected_breaker:
            shared_note = f"قاطع مشترك ({selected_breaker['code']}) يغذي اللوحات: {' ، '.join(shared_siblings)}"

        auto_paths = [
            {
                "name": path_name,
                "role": "main",
                "note": shared_note,
                "tree_link": tree_link,
                "steps": auto_steps_load_to_tr,
            }
        ]
        _ftl65._write_paths_to_stage_photos(new_panel, auto_paths)

        flat_tbl = []
        for si, st in enumerate(auto_steps_load_to_tr):
            phs = st.get("photos") if isinstance(st.get("photos"), list) else []
            first_mid = phs[0].get("media_id", "") if phs and isinstance(phs[0], dict) else str(st.get("media_id") or "")
            flat_tbl.append({
                "path_index": 1,
                "path_role": "main",
                "step_order": si + 1,
                "element_type": st.get("element_type") or "other",
                "label": f"{path_name} - {st.get('title') or ''}",
                "title": st.get("title") or "",
                "code": st.get("code") or "",
                "description": st.get("description") or "",
                "photo_id": first_mid,
                "media_id": first_mid,
                "photos": phs,
            })
        new_panel.feeder_photo_table = flat_tbl
        flag_modified(new_panel, "feeder_photo_table")

        db.add(
            OperationalAuditLog(
                actor_user_id=actor.user_id,
                action="register_panel",
                entity_type="panel",
                entity_id=new_panel.id,
                details={
                    "panel_code": new_panel.panel_code,
                    "panel_type": new_panel.panel_type,
                    "transformer_number": tr_num,
                    "parent_panel_code": parent_ep.panel_code if parent_ep else "TR",
                    "parent_breaker_code": selected_breaker["code"] if selected_breaker else None,
                    "shared_breaker_panels": shared_siblings,
                    "approval_status": approval,
                },
            )
        )
        if approval == "pending":
            try:
                db.add(
                    ChangeRequest(
                        target_type="panel",
                        target_record_id=new_panel.id,
                        requested_by_user_id=actor.user_id,
                        reason=f"إنشاء لوحة جديدة ({new_panel.panel_code} — {new_panel.panel_type}) على محول {tr_num}",
                        proposed_changes={"panel_code": new_panel.panel_code, "tr_num": tr_num},
                        status="pending",
                    )
                )
            except Exception:
                pass

        db.commit()

        # 7. Sync into Transformer SLD Layout JSON
        try:
            _ftl65.sync_panel_into_tr_tree(
                uploads_dir,
                db,
                actor,
                new_panel,
                tr_num=tr_num,
                parent_code=parent_code_for_tree,
                branch_amp=feeder_breaker_info or main_breaker_rating,
            )
        except Exception:
            pass

        # 8. Save custom lookups & Emit Critical Notification #1 ('تم إنشاء لوحة جديدة')
        try:
            save_lookup_values(
                panel_type=final_panel_type if type_key == "other" else None,
                hall=hall,
                department=department,
            )
        except Exception:
            pass

        try:
            who = resolve_actor_display_name_v87(db, actor)
            record_critical_event_v87(
                "panel_created",
                summary_ar=f"تم إنشاء لوحة جديدة ({new_panel.panel_code} — {new_panel.name}) على محول {tr_num}",
                details_ar=f"النوع: {final_panel_type} | المسار: {chain_text_tr_to_load}",
                panel_code=new_panel.panel_code,
                panel_name=new_panel.name,
                tr_num=tr_num,
                actor_name=who,
            )
        except Exception:
            pass

        try:
            _ftl65.cascade_sync_all_panels_paths_v92(db, uploads_dir=uploads_dir, target_tr=tr_num)
        except Exception:
            pass
        serialized = _serialize_panel(new_panel)
        return (
            jsonify({
                "ok": True,
                "panel": serialized,
                "panel_code": new_panel.panel_code,
                "qr_code_value": new_panel.qr_code_value,
                "chain_text_ar": chain_text_tr_to_load,
                "shared_breaker_panels": shared_siblings,
            }),
            201,
        )
