"""Automated verification of Native Flutter Client, App Icon, Manifest, and Master Documentation."""
from __future__ import annotations

from pathlib import Path
from app import create_app

ROOT = Path(__file__).resolve().parent.parent


def test_flutter_client_completeness_and_api_alignment():
    required_files = [
        "flutter_app/pubspec.yaml",
        "flutter_app/android/app/src/main/AndroidManifest.xml",
        "flutter_app/assets/icon/jade_app_icon.png",
        "flutter_app/lib/main.dart",
        "flutter_app/lib/l10n/jade_i18n.dart",
        "flutter_app/lib/services/jade_api_service.dart",
        "flutter_app/lib/screens/home_tab.dart",
        "flutter_app/lib/screens/qr_and_panels_tab.dart",
        "flutter_app/lib/screens/settings_admin_tab.dart",
    ]
    for rel in required_files:
        fp = ROOT / rel
        assert fp.exists() and fp.stat().st_size > 100, f"Missing or empty: {rel}"

    icon_bytes = (ROOT / "flutter_app/assets/icon/jade_app_icon.png").read_bytes()
    assert icon_bytes.startswith(b"\x89PNG\r\n\x1a\n")

    i18n_src = (ROOT / "flutter_app/lib/l10n/jade_i18n.dart").read_text(encoding="utf-8")
    assert "breakerControlAllowed = false" in i18n_src
    for lang_key in ("'ar':", "'tr':", "'en':"):
        assert lang_key in i18n_src

    home_src = (ROOT / "flutter_app/lib/screens/home_tab.dart").read_text(encoding="utf-8")
    assert "InteractiveViewer" in home_src
    assert "uploadTransformerRoomImage" in home_src

    api_src = (ROOT / "flutter_app/lib/services/jade_api_service.dart").read_text(encoding="utf-8")
    assert "offlineMaxHours = 24" in api_src
    for ep in ("/api/auth/login", "/api/transformers", "/api/panels", "/api/inspections", "/api/sync"):
        assert ep in api_src


def test_pwa_manifest_icon_and_master_doc_updated(tmp_path: Path):
    db_file = tmp_path / "p4.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    client = app.test_client()

    m_res = client.get("/static/manifest.json")
    assert m_res.status_code == 200
    assert m_res.get_json()["name"] in ("JADE TEXTILE EGYPT PANELS", "JADE TEXTILE CAIRO. ELECTRICAL PANELS.")

    ic_res = client.get("/static/img/jade_app_icon.png")
    assert ic_res.status_code == 200
    assert ic_res.data.startswith(b"\x89PNG")
    app.extensions["jade_cairo_engine"].dispose()

    doc_txt = (ROOT / "MASTER_PROJECT_DOCUMENTATION.md").read_text(encoding="utf-8")
    assert "d4e8f9a1b2c3" in doc_txt
    assert "(APPROVED - PENDING)" not in doc_txt
