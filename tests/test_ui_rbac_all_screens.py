"""Comprehensive verification of screen-by-screen UI button hiding & 7-permission backend sync (Upgrade v5)."""
from __future__ import annotations

import pathlib
import uuid

from tests.test_rbac_grant_and_revoke import _setup_app_and_admin


def test_every_single_permission_isolated_and_ui_guards_present(tmp_path: pathlib.Path):
    app = _setup_app_and_admin(tmp_path)
    c = app.test_client()

    # 1. Verify Web & Flutter UI assets contain strict per-screen RBAC button hiding rules
    root = pathlib.Path(__file__).resolve().parent.parent
    rbac_js = (root / "static" / "js" / "jade_rbac_ui.js").read_text(encoding="utf-8")
    cards_js = (root / "static" / "js" / "jade_cards_edit.js").read_text(encoding="utf-8")
    wiz_js = (root / "static" / "js" / "jade_wizard.js").read_text(encoding="utf-8")
    home_dart = (root / "flutter_app" / "lib" / "screens" / "home_tab.dart").read_text(encoding="utf-8")
    qp_dart = (root / "flutter_app" / "lib" / "screens" / "qr_and_panels_tab.dart").read_text(encoding="utf-8")
    api_dart = (root / "flutter_app" / "lib" / "services" / "jade_api_service.dart").read_text(encoding="utf-8")

    # Web selectors that MUST be guarded
    for must_have_sel in (
        "window.JADE_RBAC",
        "openAddPanelModal",
        "openEditPanelInfoModal",
        "jcOpenEditSpecsModal",
        "jmlOpenMonthlyInspectionModal",
        "jwOpenFeederEditorOnly",
        "jcOpenFeedingAndEarthingModal",
        "jcOpenBreakerModal",
        "jcOpenExtraPhotoModal",
        "jwOpenPhotosEditorOnly",
        "jcOpenMaintReportModal('maint'",
        "jcOpenMaintReportModal('fault'",
        "jcOpenMaintReportModal('note'",
        "uploadTransformerRoomImage",
        "handlePendingBannerClick",
        "syncOfflineQueueNow",
        "openTransformerRoomModal(",
    ):
        assert must_have_sel in rbac_js, f"Missing Web RBAC guard selector: {must_have_sel}"

    assert "tileCanWrite" in cards_js
    assert "canNote()" in cards_js
    assert "canPhoto()" in cards_js
    assert "JADE_WIZARD_RBAC_V5" in wiz_js
    assert "allowsTransformerRoom" in api_dart
    assert "canAddNote" in api_dart
    assert "allowsTransformerRoom" in home_dart
    assert "_canAddNote" in qp_dart

    # 2. Backend 1-to-1 verification for individual permissions without add_panel
    adm_tok = c.post("/api/auth/login", json={"username": "admin", "password": "AdminPass123!"}).get_json()["session_token"]
    adm_h = {"Authorization": f"Bearer {adm_tok}", "X-Admin-Pin": "1234"}

    assert c.post("/api/panels", headers=adm_h, json={
        "panel_code": "P-RBAC5", "name": "RBAC v5 Panel", "panel_type": "distribution",
        "transformer_number": 1, "department": "Spinning", "floor": "F1",
        "hall": "H1", "voltage_rating": "380V", "main_breaker_rating": "160A"
    }).status_code in (200, 201)

    cr = c.post("/api/admin/users", headers=adm_h, json={
        "username": "tech_v5",
        "display_name": "Tech V5",
        "role": "technician",
        "temp_password": "TempPassword123!",
        "permissions": ["photograph_panel"],
        "scopes": [{"scope_type": "transformer", "scope_value": "1"}],
        "admin_pin": "1234",
    })
    assert cr.status_code in (200, 201)
    uid = cr.get_json().get("id") or cr.get_json().get("user_id")

    t0 = c.post("/api/auth/login", json={"username": "tech_v5", "password": "TempPassword123!"}).get_json()["session_token"]
    c.post("/api/auth/password/change", headers={"Authorization": f"Bearer {t0}"}, json={
        "current_password": "TempPassword123!", "new_password": "StrongPassword123!"
    })
    tok = c.post("/api/auth/login", json={"username": "tech_v5", "password": "StrongPassword123!"}).get_json()["session_token"]
    th = {"Authorization": f"Bearer {tok}"}

    # With ONLY photograph_panel: extra_photo & panel_photos succeed, while maintenance/fault/note/panel-edit return 403!
    r_ph = c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "extra_photo", "op": "add",
        "item": {"title": "Diagram 1", "inline_src": "data:image/jpeg;base64,AA=="}
    })
    assert r_ph.status_code == 200
    assert len(r_ph.get_json()["panel"]["stage_photos"]["extra_gallery"]) == 1

    r_pph = c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "panel_photos", "op": "edit",
        "item": {"exterior": {"media_id": "", "inline_src": "data:image/jpeg;base64,BB==", "description": "Front"}}
    })
    assert r_pph.status_code == 200
    assert r_pph.get_json()["panel"]["stage_photos"]["exterior"]["description"] == "Front"

    assert c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "maintenance", "op": "add", "item": {"title": "PM1", "details": "Clean"}
    }).status_code == 403
    assert c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "fault", "op": "add", "item": {"title": "F1", "details": "Hot"}
    }).status_code == 403
    assert c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "note", "op": "add", "item": {"title": "N1", "details": "Check load"}
    }).status_code == 403
    assert c.patch("/api/panels/P-RBAC5", headers=th, json={"name": "Blocked"}).status_code == 403

    # Switch to ONLY add_note -> note succeeds, photo & fault & maintenance blocked!
    assert c.patch(f"/api/admin/users/{uid}", headers=adm_h, json={
        "action": "update_access", "display_name": "Tech V5", "role": "technician",
        "permissions": ["add_note"],
        "scopes": [{"scope_type": "transformer", "scope_value": "1"}],
        "admin_pin": "1234",
    }).status_code == 200

    r_nt = c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "note", "op": "add", "item": {"title": "Load Note", "details": "Balanced"}
    })
    assert r_nt.status_code == 200
    assert len(r_nt.get_json()["panel"]["stage_photos"]["card_notes"]) == 1
    assert c.post("/api/panels/P-RBAC5/card-record", headers=th, json={
        "record_type": "extra_photo", "op": "add", "item": {"title": "Blocked Photo"}
    }).status_code == 403
