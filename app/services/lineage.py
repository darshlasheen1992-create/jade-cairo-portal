"""Panel primary profile, upstream/downstream SLD lineage, and isolated transformer networks (TR 1..6)."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.operations_extended import (
    FaultReport,
    PreventiveMaintenanceRecord,
    TransformerRoomMap,
)
from app.models.panels import ElectricalPanel, InspectionRecord

TR_SCHEMATIC_TITLES = {
    1: (
        "\u0645\u062d\u0648\u0644 1 - \u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a",
        "Trafo 1 - İdari Bina",
        "Transformer 1 - Admin Building",
    ),
    2: (
        "\u0645\u062d\u0648\u0644 2 - \u0627\u0644\u0642\u0635 \u0648\u0627\u0644\u0637\u0628\u0627\u0639\u0629",
        "Trafo 2 - Kesim ve Baskı",
        "Transformer 2 - Cutting & Printing",
    ),
    3: (
        "\u0645\u062d\u0648\u0644 3 - \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f",
        "Trafo 3 - Yeni Üretim",
        "Transformer 3 - New Production",
    ),
    4: (
        "\u0645\u062d\u0648\u0644 4 - \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u0642\u062f\u064a\u0645",
        "Trafo 4 - Eski Üretim",
        "Transformer 4 - Old Production",
    ),
    5: (
        "\u0645\u062d\u0648\u0644 5 - \u0627\u0644\u0643\u0646\u062f\u064a\u0629",
        "Trafo 5 - Kanadiya",
        "Transformer 5 - El-Kanadiya",
    ),
    6: (
        "\u0645\u062d\u0648\u0644 6 - \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f",
        "Trafo 6 - Yeni Fabrika",
        "Transformer 6 - New Factory",
    ),
}


def extract_clean_panel_code(fed_raw: str | None) -> str | None:
    if not fed_raw:
        return None
    clean = fed_raw.strip()
    if not clean:
        return None
    return clean.split("(")[0].strip()


def validate_feeder_isolation(
    db_session: Session,
    *,
    panel_code: str,
    transformer_number: int | None,
    fed_from_panel_code: str | None, **_extra_kw
) -> tuple[bool, str]:
    """Ensure each transformer network (1..6) is strictly isolated and loop-free."""
    parent_code = extract_clean_panel_code(fed_from_panel_code)
    if not parent_code:
        return (True, "ok")
    if parent_code.upper() == panel_code.strip().upper():
        return (False, "self_feed_forbidden")

    parent = db_session.query(ElectricalPanel).filter_by(panel_code=parent_code).first()
    if parent is None:
        return (True, "ok")

    if parent.transformer_number != transformer_number:
        return (False, "cross_transformer_feed_forbidden")

    visited = {panel_code.strip().upper()}
    cursor = parent
    steps = 0
    while cursor is not None and steps < 25:
        code_up = cursor.panel_code.upper()
        if code_up in visited:
            return (False, "circular_feed_forbidden")
        visited.add(code_up)
        next_code = extract_clean_panel_code(cursor.fed_from_panel_code)
        cursor = (
            db_session.query(ElectricalPanel).filter_by(panel_code=next_code).first()
            if next_code
            else None
        )
        steps += 1
    return (True, "ok")


def build_panel_info_and_lineage(db_session: Session, panel: ElectricalPanel) -> dict:
    """Compute upstream chain, downstream panels, and operational summary for a panel."""
    all_panels = db_session.scalars(select(ElectricalPanel)).all()
    by_code = {p.panel_code: p for p in all_panels}

    upstream_chain: list[dict] = []
    seen = {panel.panel_code}
    curr_parent_code = extract_clean_panel_code(panel.fed_from_panel_code)
    link_breaker = panel.feeder_breaker_info
    while curr_parent_code and curr_parent_code not in seen:
        seen.add(curr_parent_code)
        parent_obj = by_code.get(curr_parent_code)
        if parent_obj is None:
            upstream_chain.append({
                "panel_code": curr_parent_code,
                "name": curr_parent_code,
                "panel_type": "main",
                "main_breaker_rating": "-",
                "via_breaker": link_breaker or "-",
                "registered": False,
            })
            break
        upstream_chain.append({
            "panel_code": parent_obj.panel_code,
            "panel_number": parent_obj.panel_number,
            "name": parent_obj.name,
            "panel_type": parent_obj.panel_type,
            "main_breaker_rating": parent_obj.main_breaker_rating,
            "via_breaker": link_breaker or "-",
            "registered": True,
        })
        link_breaker = parent_obj.feeder_breaker_info
        curr_parent_code = extract_clean_panel_code(parent_obj.fed_from_panel_code)
    upstream_chain.reverse()

    downstream_panels: list[dict] = []
    for candidate in sorted(all_panels, key=lambda x: x.panel_code):
        if candidate.id == panel.id:
            continue
        if candidate.transformer_number != panel.transformer_number:
            continue
        if extract_clean_panel_code(candidate.fed_from_panel_code) == panel.panel_code:
            downstream_panels.append({
                "panel_code": candidate.panel_code,
                "panel_number": candidate.panel_number,
                "name": candidate.name,
                "panel_type": candidate.panel_type,
                "feeder_breaker_info": candidate.feeder_breaker_info or "-",
                "main_breaker_rating": candidate.main_breaker_rating,
                "department": candidate.department,
                "hall": candidate.hall,
            })

    insp_count = db_session.query(InspectionRecord).filter_by(panel_id=panel.id).count()
    pm_count = db_session.query(PreventiveMaintenanceRecord).filter_by(panel_id=panel.id).count()
    open_faults = db_session.query(FaultReport).filter_by(panel_id=panel.id, resolution_status="open").count()
    tr_titles = TR_SCHEMATIC_TITLES.get(panel.transformer_number or 0)

    return {
        "transformer_titles": {
            "ar": tr_titles[0],
            "tr": tr_titles[1],
            "en": tr_titles[2],
        } if tr_titles else None,
        "is_root_panel": len(upstream_chain) == 0,
        "upstream_chain": upstream_chain,
        "downstream_panels": downstream_panels,
        "summary": {
            "total_inspections": insp_count,
            "total_maintenance": pm_count,
            "open_faults": open_faults,
        },
    }


def build_transformer_network_tree(db_session: Session, room_number: int) -> dict:
    """Return isolated hierarchy tree of panels belonging exclusively to Transformer Room 1..6."""
    panels = (
        db_session.query(ElectricalPanel)
        .filter_by(transformer_number=room_number)
        .order_by(ElectricalPanel.panel_code.asc())
        .all()
    )
    by_code = {p.panel_code: p for p in panels}
    children_map: dict[str, list[ElectricalPanel]] = {p.panel_code: [] for p in panels}
    roots: list[ElectricalPanel] = []

    for p in panels:
        p_fed = extract_clean_panel_code(p.fed_from_panel_code)
        if p_fed and p_fed in by_code and p_fed != p.panel_code:
            children_map[p_fed].append(p)
        else:
            roots.append(p)

    def _node(panel_obj: ElectricalPanel, visited: set[str]) -> dict:
        visited.add(panel_obj.panel_code)
        kids = [
            _node(ch, visited)
            for ch in children_map.get(panel_obj.panel_code, [])
            if ch.panel_code not in visited
        ]
        return {
            "panel_code": panel_obj.panel_code,
            "panel_number": panel_obj.panel_number,
            "name": panel_obj.name,
            "panel_type": panel_obj.panel_type,
            "main_breaker_rating": panel_obj.main_breaker_rating,
            "rated_current_a": panel_obj.rated_current_a,
            "feeder_breaker_info": panel_obj.feeder_breaker_info,
            "department": panel_obj.department,
            "outgoing_breakers_count": len(panel_obj.outgoing_breakers or []),
            "children": kids,
        }

    visited_codes: set[str] = set()
    tree = [_node(r, visited_codes) for r in roots]
    titles = TR_SCHEMATIC_TITLES.get(room_number, (f"TR-{room_number}", f"TR-{room_number}", f"TR-{room_number}"))
    return {
        "room_number": room_number,
        "title_ar": titles[0],
        "title_tr": titles[1],
        "title_en": titles[2],
        "total_panels": len(panels),
        "roots": tree,
    }


def seed_jade_real_networks(db_session: Session, admin_id: str | None = None) -> None:
    """Clean unused placeholder panels and upsert authentic Arabic panels for TR 1..6."""
    _custom_tr_v105 = {}
    try:
        import json as _j105
        from pathlib import Path as _P105
        _cf105 = _P105(__file__).resolve().parent.parent.parent / "instance" / "transformer_names_v105.json"
        if _cf105.is_file():
            _raw105 = _j105.loads(_cf105.read_text(encoding="utf-8"))
            if isinstance(_raw105, dict):
                _custom_tr_v105 = _raw105
    except Exception:
        _custom_tr_v105 = {}
    for num, (ar_t, tr_t, en_t) in list(TR_SCHEMATIC_TITLES.items()):
        _c105 = _custom_tr_v105.get(str(num))
        if isinstance(_c105, dict) and str(_c105.get("title_ar") or "").strip():
            ar_t = str(_c105.get("title_ar")).strip()[:120]
            en_t = str(_c105.get("title_en") or ar_t).strip()[:120]
            tr_t = str(_c105.get("title_tr") or ar_t).strip()[:120]
            TR_SCHEMATIC_TITLES[num] = (ar_t, tr_t, en_t)
        rm = db_session.get(TransformerRoomMap, num)
        if rm is not None:
            rm.title_ar = ar_t
            rm.title_tr = tr_t
            rm.title_en = en_t

    old_dummies = (
        "JADE-MAIN-TR1-MDP01",
        "JADE-SPIN-G-SDP01",
        "JADE-WEAV-G-DP04",
        "JADE-GEN-SYNC-01",
        "JADE-UPS-SPIN-01",
    )
    for dcode in old_dummies:
        dp = db_session.query(ElectricalPanel).filter_by(panel_code=dcode).first()
        if dp is not None:
            has_rec = (
                db_session.query(InspectionRecord).filter_by(panel_id=dp.id).count()
                + db_session.query(PreventiveMaintenanceRecord).filter_by(panel_id=dp.id).count()
                + db_session.query(FaultReport).filter_by(panel_id=dp.id).count()
            )
            if has_rec == 0:
                db_session.delete(dp)
    db_session.flush()

    real_panels = [
        # === TR-1: Admin Building (LV PANEL 1 / 1600A) ===
        {
            "panel_number": "LV-001", "panel_code": "LV-PANEL-1",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0623\u062d\u0645\u0627\u0644 \u0645\u062d\u0648\u0644 \u0631\u0642\u0645 1 - \u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a",
            "panel_type": "main", "transformer_number": 1, "fed_from_panel_code": None,
            "feeder_breaker_info": "-Q1 / 3P / ACB / 1600A",
            "department": "\u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 1",
            "voltage_rating": "400V / 220V (3P+N+PE)",
            "rated_current_a": "1443.8A", "main_breaker_rating": "-Q1 : 3P / ACB / 1600A",
            "cable_and_description": "\u0627\u0644\u0644\u0648\u062d\u0629 \u0627\u0644\u0639\u0645\u0648\u0645\u064a\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0644\u0645\u062d\u0648\u0644 1",
            "outgoing_breakers": [
                {"code": "-Q2", "rating": "3P / MCCB / 250A", "label": "\u0627\u0644\u0628\u0627\u0648\u0631 \u0641\u0627\u0643\u062a\u0648\u0631", "target_panel_code": None, "is_spare": False},
                {"code": "-Q3", "rating": "3P / MCCB / 800A", "label": "\u0645\u062e\u0632\u0646 \u0627\u0644\u062f\u0631\u062c\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629 \u0648\u0644\u0648\u062d\u0629 \u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a", "target_panel_code": "LV-PANEL-5", "is_spare": False},
                {"code": "-Q4", "rating": "3P / MCCB / 100A", "label": "\u0627\u0644\u0644\u0648\u062c\u0633\u062a\u064a\u0643 + \u0627\u0644\u0631\u064a\u0633\u0628\u0634\u0646 2", "target_panel_code": "LV-PANEL-12", "is_spare": False},
                {"code": "-Q5", "rating": "3P / MCCB / 100A", "label": "\u0645\u0648\u062a\u0648\u0631 \u0645\u064a\u0627\u0647 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0625\u0646\u0634\u0627\u0621\u0627\u062a", "target_panel_code": "LV-PANEL-14", "is_spare": False},
                {"code": "-Q6", "rating": "3P / MCCB / 100A", "label": "\u0645\u0643\u062a\u0628 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u0635\u0646\u0627\u0639\u064a + \u0645\u0627\u0643\u064a\u0646\u0629 CIB", "target_panel_code": None, "is_spare": False},
                {"code": "-Q7", "rating": "3P / MCCB / 630A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
                {"code": "-Q8", "rating": "3P / MCCB / 100A", "label": "\u0627\u0644\u0645\u0633\u062c\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q9", "rating": "3P / MCCB / 100A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
                {"code": "-Q10", "rating": "3P / MCCB / 400A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
                {"code": "-Q11", "rating": "3P / MCCB / 400A", "label": "\u063a\u0631\u0641\u0629 \u0625\u0637\u0641\u0627\u0621 \u0627\u0644\u0637\u0644\u0645\u0628\u0627\u062a 2 \u0648\u0627\u0644\u0625\u0646\u0634\u0627\u0621\u0627\u062a", "target_panel_code": "LV-PANEL-10", "is_spare": False},
            ],
        },
        {
            "panel_number": "LV-005", "panel_code": "LV-PANEL-5",
            "name": "\u0645\u062e\u0632\u0646 \u0627\u0644\u062f\u0631\u062c\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629 \u0648\u0644\u0648\u062d\u0629 \u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a",
            "panel_type": "sub", "transformer_number": 1, "fed_from_panel_code": "LV-PANEL-1",
            "feeder_breaker_info": "-Q3 / 3P / MCCB / 800A",
            "department": "\u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0625\u062f\u0627\u0631\u064a \u0648\u0627\u0644\u0645\u062e\u0627\u0632\u0646",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0645\u062e\u0632\u0646 \u0627\u0644\u062f\u0631\u062c\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629",
            "warehouse": "\u0645\u062e\u0632\u0646 \u0627\u0644\u062f\u0631\u062c\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "800A",
            "main_breaker_rating": "3P / MCCB / 800A", "outgoing_breakers": [],
        },
        {
            "panel_number": "LV-012", "panel_code": "LV-PANEL-12",
            "name": "\u0627\u0644\u0644\u0648\u062c\u0633\u062a\u064a\u0643 + \u0627\u0644\u0631\u064a\u0633\u0628\u0634\u0646 2",
            "panel_type": "distribution", "transformer_number": 1, "fed_from_panel_code": "LV-PANEL-1",
            "feeder_breaker_info": "-Q4 / 3P / MCCB / 100A",
            "department": "\u0627\u0644\u0644\u0648\u062c\u0633\u062a\u064a\u0643",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0627\u0644\u0631\u064a\u0633\u0628\u0634\u0646 2",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "100A",
            "main_breaker_rating": "3P / MCCB / 100A", "outgoing_breakers": [],
        },
        {
            "panel_number": "LV-014", "panel_code": "LV-PANEL-14",
            "name": "\u0645\u0648\u062a\u0648\u0631 \u0645\u064a\u0627\u0647 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0625\u0646\u0634\u0627\u0621\u0627\u062a",
            "panel_type": "distribution", "transformer_number": 1, "fed_from_panel_code": "LV-PANEL-1",
            "feeder_breaker_info": "-Q5 / 3P / MCCB / 100A",
            "department": "\u0627\u0644\u0645\u0631\u0627\u0641\u0642 \u0648\u0627\u0644\u0645\u064a\u0627\u0647",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0625\u0646\u0634\u0627\u0621\u0627\u062a",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "100A",
            "main_breaker_rating": "3P / MCCB / 100A", "outgoing_breakers": [],
        },
        {
            "panel_number": "LV-010", "panel_code": "LV-PANEL-10",
            "name": "\u063a\u0631\u0641\u0629 \u0625\u0637\u0641\u0627\u0621 \u0627\u0644\u0637\u0644\u0645\u0628\u0627\u062a 2 \u0648\u0627\u0644\u0625\u0646\u0634\u0627\u0621\u0627\u062a",
            "panel_type": "sub", "transformer_number": 1, "fed_from_panel_code": "LV-PANEL-1",
            "feeder_breaker_info": "-Q11 / 3P / MCCB / 400A",
            "department": "\u0627\u0644\u0625\u0637\u0641\u0627\u0621 \u0648\u0627\u0644\u0645\u0631\u0627\u0641\u0642",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0627\u0644\u0637\u0644\u0645\u0628\u0627\u062a 2",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "400A",
            "main_breaker_rating": "3P / MCCB / 400A", "outgoing_breakers": [],
        },
        # === TR-2: Cutting & Printing (LV PANEL 2 / 2500A) ===
        {
            "panel_number": "LV-002", "panel_code": "LV-PANEL-2",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0645\u062d\u0648\u0644 \u0631\u0642\u0645 2 - \u0627\u0644\u0642\u0635 \u0648\u0627\u0644\u0637\u0628\u0627\u0639\u0629",
            "panel_type": "main", "transformer_number": 2, "fed_from_panel_code": None,
            "feeder_breaker_info": "-Q1 / 3P / ACB / 2500A",
            "department": "\u0627\u0644\u0642\u0635 \u0648\u0627\u0644\u0637\u0628\u0627\u0639\u0629",
            "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 2",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "2165A",
            "main_breaker_rating": "-Q1 : 3P / ACB / 2500A",
            "outgoing_breakers": [
                {"code": "-Q2", "rating": "3P / MCCB / 1250A", "label": "\u0627\u0644\u0628\u0627\u0648\u0631 \u0641\u0627\u0643\u062a\u0648\u0631", "target_panel_code": None, "is_spare": False},
                {"code": "-Q3", "rating": "3P / MCCB / 630A", "label": "\u062a\u0643\u064a\u064a\u0641\u0627\u062a \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": "LV-PANEL-50", "is_spare": False},
                {"code": "-Q4", "rating": "3P / MCB / 63A", "label": "\u0625\u0646\u0627\u0631\u0629 \u0648\u0645\u0631\u0627\u0648\u062d \u0627\u0644\u0645\u062d\u0648\u0644", "target_panel_code": None, "is_spare": False},
                {"code": "-Q5", "rating": "1P / MCB / 32A", "label": "\u0645\u0631\u0627\u0648\u062d \u062a\u0628\u0631\u064a\u062f \u0627\u0644\u0645\u062d\u0648\u0644 \u0627\u0644\u062c\u0627\u0641", "target_panel_code": None, "is_spare": False},
                {"code": "-QF1", "rating": "3P / MCCB / 1250A", "label": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0637\u0628\u0627\u0639\u0629", "target_panel_code": "LV-PANEL-6", "is_spare": False},
                {"code": "-QF2", "rating": "3P / MCCB / 1250A", "label": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0642\u0635", "target_panel_code": "LV-PANEL-7", "is_spare": False},
            ],
        },
        {
            "panel_number": "LV-006", "panel_code": "LV-PANEL-6",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0637\u0628\u0627\u0639\u0629",
            "panel_type": "sub", "transformer_number": 2, "fed_from_panel_code": "LV-PANEL-2",
            "feeder_breaker_info": "-QF1 / 3P / MCCB / 1250A",
            "department": "\u0627\u0644\u0637\u0628\u0627\u0639\u0629", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 \u0627\u0644\u0637\u0628\u0627\u0639\u0629",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "1250A",
            "main_breaker_rating": "3P / MCCB / 1250A", "outgoing_breakers": [],
        },
        {
            "panel_number": "LV-007", "panel_code": "LV-PANEL-7",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0642\u0635",
            "panel_type": "sub", "transformer_number": 2, "fed_from_panel_code": "LV-PANEL-2",
            "feeder_breaker_info": "-QF2 / 3P / MCCB / 1250A",
            "department": "\u0627\u0644\u0642\u0635", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 \u0627\u0644\u0642\u0635",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "1250A",
            "main_breaker_rating": "3P / MCCB / 1250A", "outgoing_breakers": [],
        },
        {
            "panel_number": "LV-050", "panel_code": "LV-PANEL-50",
            "name": "\u062a\u0643\u064a\u064a\u0641\u0627\u062a \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f",
            "panel_type": "distribution", "transformer_number": 2, "fed_from_panel_code": "LV-PANEL-2",
            "feeder_breaker_info": "-Q3 / 3P / MCCB / 630A",
            "department": "\u0627\u0644\u062a\u0643\u064a\u064a\u0641 \u0627\u0644\u0645\u0631\u0643\u0632\u064a", "floor": "\u0627\u0644\u0633\u0637\u062d", "hall": "\u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "630A",
            "main_breaker_rating": "3P / MCCB / 630A", "outgoing_breakers": [],
        },
        # === TR-3: New Production (400V / 2165A) ===
        {
            "panel_number": "LV-003", "panel_code": "LV-PANEL-3",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0623\u062d\u0645\u0627\u0644 \u0645\u062d\u0648\u0644 \u0631\u0642\u0645 3 - \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f",
            "panel_type": "main", "transformer_number": 3, "fed_from_panel_code": None,
            "feeder_breaker_info": "2x (3P / ACB / 1600A)",
            "department": "\u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 3",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "2165A",
            "main_breaker_rating": "2x (3P / ACB / 1600A)",
            "outgoing_breakers": [
                {"code": "-PF", "rating": "3P / MCCB / 800A", "label": "\u0627\u0644\u0628\u0627\u0648\u0631 \u0641\u0627\u0643\u062a\u0648\u0631", "target_panel_code": None, "is_spare": False},
                {"code": "-Q11", "rating": "3P / MCCB / 125A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
                {"code": "-Q12", "rating": "3P / MCCB / 800A", "label": "\u0639\u0645\u0648\u0645\u064a \u0644\u0648\u062d\u0629 \u062a\u0643\u064a\u064a\u0641\u0627\u062a \u0635\u0627\u0644\u0629 10 \u0642\u062f\u064a\u0645\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q15", "rating": "3P / MCCB / 125A", "label": "\u0645\u062e\u0632\u0646 \u0627\u0644\u0623\u0642\u0645\u0634\u0629 \u0631\u0642\u0645 1 (\u0645\u062e\u0632\u0646 \u064a\u0627\u0645\u0648\u0631)", "target_panel_code": None, "is_spare": False},
                {"code": "-Q19", "rating": "3P / MCCB / 125A", "label": "\u0627\u0644\u0645\u0637\u0639\u0645 \u0627\u0644\u0642\u062f\u064a\u0645", "target_panel_code": None, "is_spare": False},
                {"code": "-Q22", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0639\u0645\u0648\u0645\u064a \u0625\u0636\u0627\u0621\u0629 \u0635\u0627\u0644\u0629 10", "target_panel_code": None, "is_spare": False},
                {"code": "-Q25", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0628 \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": "TR3-TRAIN-DP", "is_spare": False},
                {"code": "-Q30", "rating": "3P / MCCB / 125A", "label": "\u0644\u0648\u062d\u0629 \u0623\u0645\u0646 \u0627\u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q31", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0627\u0644\u0625\u0643\u0633\u0633\u0648\u0627\u0631 \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": "TR3-ACC-DP", "is_spare": False},
            ],
        },
        {
            "panel_number": "TR3-025", "panel_code": "TR3-TRAIN-DP",
            "name": "\u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0628 \u0627\u0644\u062c\u062f\u064a\u062f",
            "panel_type": "distribution", "transformer_number": 3, "fed_from_panel_code": "LV-PANEL-3",
            "feeder_breaker_info": "-Q25 / 3P / MCCB / 250A",
            "department": "\u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0628",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "250A",
            "main_breaker_rating": "3P / MCCB / 250A", "outgoing_breakers": [],
        },
        {
            "panel_number": "TR3-031", "panel_code": "TR3-ACC-DP",
            "name": "\u0644\u0648\u062d\u0629 \u0627\u0644\u0625\u0643\u0633\u0633\u0648\u0627\u0631 \u0627\u0644\u062c\u062f\u064a\u062f",
            "panel_type": "distribution", "transformer_number": 3, "fed_from_panel_code": "LV-PANEL-3",
            "feeder_breaker_info": "-Q31 / 3P / MCCB / 250A",
            "department": "\u0627\u0644\u0625\u0643\u0633\u0633\u0648\u0627\u0631", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 \u0627\u0644\u0625\u0643\u0633\u0633\u0648\u0627\u0631",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "250A",
            "main_breaker_rating": "3P / MCCB / 250A", "outgoing_breakers": [],
        },
        # === TR-4: Old Production (LV PANEL 4 / 2500A) ===
        {
            "panel_number": "LV-004", "panel_code": "LV-PANEL-4",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0623\u062d\u0645\u0627\u0644 \u0645\u062d\u0648\u0644 \u0631\u0642\u0645 4 - \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u0642\u062f\u064a\u0645",
            "panel_type": "main", "transformer_number": 4, "fed_from_panel_code": None,
            "feeder_breaker_info": "3P / ACB / 2500A",
            "department": "\u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u0642\u062f\u064a\u0645", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 4",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "2500A",
            "main_breaker_rating": "3P / ACB / 2500A",
            "outgoing_breakers": [
                {"code": "-PF", "rating": "3P / MCCB / 1250A", "label": "\u0627\u0644\u0628\u0627\u0648\u0631 \u0641\u0627\u0643\u062a\u0648\u0631", "target_panel_code": None, "is_spare": False},
                {"code": "-B1", "rating": "3P / ACB / 1600A", "label": "\u0639\u0645\u0648\u0645\u064a \u0641\u0631\u0639\u064a 1 (1600A)", "target_panel_code": None, "is_spare": False},
                {"code": "-B2", "rating": "3P / MCCB / 800A", "label": "\u0639\u0645\u0648\u0645\u064a \u0641\u0631\u0639\u064a 2 (800A)", "target_panel_code": None, "is_spare": False},
                {"code": "-B3", "rating": "3P / ACB / 1250A", "label": "\u0639\u0645\u0648\u0645\u064a \u0641\u0631\u0639\u064a 3 (1250A)", "target_panel_code": None, "is_spare": False},
            ],
        },
        # === TR-5: El-Kanadiya (3200A) ===
        {
            "panel_number": "LV-005K", "panel_code": "LV-PANEL-TR5",
            "name": "\u0623\u062d\u0645\u0627\u0644 \u0645\u062d\u0648\u0644 \u0631\u0642\u0645 5 - \u0627\u0644\u0643\u0646\u062f\u064a\u0629",
            "panel_type": "main", "transformer_number": 5, "fed_from_panel_code": None,
            "feeder_breaker_info": "3P / ACB / 3200A",
            "department": "\u0627\u0644\u0643\u0646\u062f\u064a\u0629", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 5",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "1443.4A",
            "main_breaker_rating": "3P / ACB / 3200A",
            "outgoing_breakers": [
                {"code": "-Q2", "rating": "3P / MCCB / 400A", "label": "\u0644\u0648\u062d\u062a\u064a\u0646 \u0625\u0646\u062a\u0627\u062c 5 + 6", "target_panel_code": "TR5-PROD-5-6", "is_spare": False},
                {"code": "-Q3", "rating": "3P / MCCB / 400A", "label": "\u0644\u0648\u062d\u062a\u064a\u0646 \u0625\u0646\u062a\u0627\u062c 7 + 8", "target_panel_code": None, "is_spare": False},
                {"code": "-Q4", "rating": "3P / MCCB / 400A", "label": "\u0643\u0645\u0628\u0631\u0648\u0633\u0631 \u0647\u0648\u0627\u0621 \u0641\u0648\u0642 \u0643\u0627\u0641\u062a\u064a\u0631\u064a\u0627 2", "target_panel_code": None, "is_spare": False},
                {"code": "-Q5", "rating": "3P / MCCB / 400A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 1 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q6", "rating": "3P / MCCB / 400A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 2 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q7", "rating": "3P / MCCB / 400A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 3 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q8", "rating": "3P / MCCB / 400A", "label": "\u0627\u0644\u0643\u0627\u0641\u062a\u064a\u0631\u064a\u0627 \u0627\u0644\u062c\u062f\u064a\u062f\u0629 + \u0644\u0648\u062d\u0629 \u062e\u062f\u0645\u0627\u062a \u0627\u0644\u0645\u062d\u0648\u0644", "target_panel_code": None, "is_spare": False},
                {"code": "-Q9", "rating": "3P / MCCB / 400A", "label": "\u0639\u0645\u0648\u0645 \u0627\u0644\u0634\u062d\u0646 \u0648\u0627\u0644\u0625\u062f\u0627\u0631\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q10", "rating": "3P / MCCB / 250A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
                {"code": "-Q11", "rating": "3P / MCCB / 63A", "label": "\u0641\u0627\u0631\u063a (\u0627\u062d\u062a\u064a\u0627\u0637\u064a)", "target_panel_code": None, "is_spare": True},
            ],
        },
        {
            "panel_number": "TR5-P56", "panel_code": "TR5-PROD-5-6",
            "name": "\u0644\u0648\u062d\u062a\u064a\u0646 \u0625\u0646\u062a\u0627\u062c 5 + 6",
            "panel_type": "sub", "transformer_number": 5, "fed_from_panel_code": "LV-PANEL-TR5",
            "feeder_breaker_info": "-Q2 / 3P / MCCB / 400A",
            "department": "\u0627\u0644\u0643\u0646\u062f\u064a\u0629", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 5 + 6",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "400A",
            "main_breaker_rating": "3P / MCCB / 400A", "outgoing_breakers": [],
        },
        # === TR-6: New Factory (LV PANEL 202 / 1600A) ===
        {
            "panel_number": "LV-202", "panel_code": "LV-PANEL-202",
            "name": "\u0645\u062d\u0648\u0644 \u0631\u0642\u0645 6 - \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f",
            "panel_type": "main", "transformer_number": 6, "fed_from_panel_code": None,
            "feeder_breaker_info": "-Q1 / 3P / ACB / 1600A",
            "department": "\u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 6",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "1443.8A",
            "main_breaker_rating": "-Q1 : 3P / ACB / 1600A",
            "outgoing_breakers": [
                {"code": "-Q2", "rating": "3P / MCCB / 800A", "label": "\u0627\u0644\u0628\u0627\u0648\u0631 \u0641\u0627\u0643\u062a\u0648\u0631", "target_panel_code": None, "is_spare": False},
                {"code": "-Q3", "rating": "3P / MCCB / 800A", "label": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": "TR6-PROD-MAIN", "is_spare": False},
                {"code": "-Q4", "rating": "3P / MCCB / 800A", "label": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u062a\u0643\u064a\u064a\u0641\u0627\u062a \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": "TR6-HVAC-MAIN", "is_spare": False},
            ],
        },
        {
            "panel_number": "TR6-SM1", "panel_code": "TR6-PROD-MAIN",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f 800A",
            "panel_type": "sub", "transformer_number": 6, "fed_from_panel_code": "LV-PANEL-202",
            "feeder_breaker_info": "-Q3 / 3P / MCCB / 800A",
            "department": "\u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0627\u0644\u0625\u0646\u062a\u0627\u062c \u0627\u0644\u062c\u062f\u064a\u062f",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "800A",
            "main_breaker_rating": "3P / MCCB / 800A",
            "outgoing_breakers": [
                {"code": "-Q6", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0635\u0627\u0644\u0629 \u0631\u0642\u0645 1 \u0627\u0644\u062c\u062f\u064a\u062f\u0629", "target_panel_code": "TR6-HALL-1", "is_spare": False},
                {"code": "-Q7", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0635\u0627\u0644\u0629 \u0631\u0642\u0645 2 \u0627\u0644\u062c\u062f\u064a\u062f\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q8", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0635\u0627\u0644\u0629 \u0631\u0642\u0645 3 \u0627\u0644\u062c\u062f\u064a\u062f\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q9", "rating": "3P / MCCB / 250A", "label": "\u0644\u0648\u062d\u0629 \u0635\u0627\u0644\u0629 \u0631\u0642\u0645 4 \u0627\u0644\u062c\u062f\u064a\u062f\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q10", "rating": "3P / MCCB / 125A", "label": "\u0627\u0644\u0628\u0631\u064a\u0633\u062a\u0648\u0644 \u0627\u0644\u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
            ],
        },
        {
            "panel_number": "TR6-SM2", "panel_code": "TR6-HVAC-MAIN",
            "name": "\u0639\u0645\u0648\u0645\u064a \u0627\u0644\u062a\u0643\u064a\u064a\u0641\u0627\u062a \u0627\u0644\u062c\u062f\u064a\u062f 800A",
            "panel_type": "sub", "transformer_number": 6, "fed_from_panel_code": "LV-PANEL-202",
            "feeder_breaker_info": "-Q4 / 3P / MCCB / 800A",
            "department": "\u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0627\u0644\u062a\u0643\u064a\u064a\u0641\u0627\u062a",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "800A",
            "main_breaker_rating": "3P / MCCB / 800A",
            "outgoing_breakers": [
                {"code": "-Q12", "rating": "3P / MCCB / 250A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 4 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q13", "rating": "3P / MCCB / 250A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 5 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q14", "rating": "3P / MCCB / 250A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 6 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q15", "rating": "3P / MCCB / 250A", "label": "\u062a\u0643\u064a\u064a\u0641 \u0631\u0642\u0645 7 \u0625\u0646\u062a\u0627\u062c \u062c\u062f\u064a\u062f", "target_panel_code": None, "is_spare": False},
                {"code": "-Q16", "rating": "3P / MCCB / 125A", "label": "\u0627\u0644\u0635\u064a\u0627\u0646\u0629 \u0627\u0644\u062c\u062f\u064a\u062f\u0629", "target_panel_code": None, "is_spare": False},
                {"code": "-Q17", "rating": "3P / MCCB / 125A", "label": "\u0645\u062e\u0632\u0646 \u0623\u0642\u0645\u0634\u0629 \u0631\u0642\u0645 3", "target_panel_code": None, "is_spare": False},
            ],
        },
        {
            "panel_number": "TR6-H1", "panel_code": "TR6-HALL-1",
            "name": "\u0644\u0648\u062d\u0629 \u0635\u0627\u0644\u0629 \u0631\u0642\u0645 1 \u0627\u0644\u062c\u062f\u064a\u062f\u0629",
            "panel_type": "distribution", "transformer_number": 6, "fed_from_panel_code": "TR6-PROD-MAIN",
            "feeder_breaker_info": "-Q6 / 3P / MCCB / 250A",
            "department": "\u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u062c\u062f\u064a\u062f", "floor": "\u0627\u0644\u0623\u0631\u0636\u064a", "hall": "\u0635\u0627\u0644\u0629 1 \u0627\u0644\u062c\u062f\u064a\u062f\u0629",
            "voltage_rating": "400V / 220V (3P+N+PE)", "rated_current_a": "250A",
            "main_breaker_rating": "3P / MCCB / 250A", "outgoing_breakers": [],
        },
    ]

    for item in real_panels:
        existing = db_session.query(ElectricalPanel).filter_by(panel_code=item["panel_code"]).first()
        if existing is None:
            db_session.add(
                ElectricalPanel(
                    panel_number=item["panel_number"],
                    panel_code=item["panel_code"],
                    qr_code_value=f"JADE-QR:{item['panel_code']}",
                    name=item["name"],
                    panel_type=item["panel_type"],
                    transformer_number=item["transformer_number"],
                    fed_from_panel_code=item["fed_from_panel_code"],
                    feeder_breaker_info=item.get("feeder_breaker_info"),
                    department=item["department"],
                    floor=item["floor"],
                    hall=item["hall"],
                    warehouse=item.get("warehouse"),
                    voltage_rating=item["voltage_rating"],
                    rated_current_a=item.get("rated_current_a"),
                    main_breaker_rating=item["main_breaker_rating"],
                    cable_and_description=item.get("cable_and_description"),
                    outgoing_breakers=item.get("outgoing_breakers", []),
                    stage_photos={},
                    approval_status="approved",
                    created_by_user_id=admin_id,
                    approved_by_user_id=admin_id,
                )
            )
        else:
            existing.name = item["name"]
            existing.department = item["department"]
            existing.floor = item["floor"]
            existing.hall = item["hall"]
            existing.feeder_breaker_info = item.get("feeder_breaker_info")
            existing.rated_current_a = item.get("rated_current_a")
            existing.main_breaker_rating = item["main_breaker_rating"]
            if item.get("outgoing_breakers"):
                existing.outgoing_breakers = item["outgoing_breakers"]
    db_session.commit()
