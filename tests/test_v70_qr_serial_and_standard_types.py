# -*- coding: utf-8 -*-
import re
from wsgi import app

def test_v70_standard_panel_types_and_sequential_lv_qr():
    with app.test_client() as c:
        r_types = c.get("/api/panels/standard-types")
        assert r_types.status_code == 200
        data_t = r_types.get_json()
        assert data_t["ok"] is True
        codes = [t["code"] for t in data_t["types"]]
        for expected in ("MDB", "ODP", "EMDB", "ATS", "SYNC", "SMDB", "DB", "LP_PP", "MCC", "APFC", "UPS", "HVAC", "OTHER"):
            assert expected in codes

        # Verify 5 operational alert events strictly enforced
        assert set(data_t["allowed_alert_events"]) == {
            "PANEL_CREATED",
            "PANEL_DELETED",
            "PANEL_PATH_UPDATED",
            "TRANSFORMER_DIAGRAM_UPDATED",
            "INSPECTION_OUT_OF_SPEC",
        }

        # Verify sequential QR generation increments: NNN LV PANEL -> (NNN+1) LV PANEL
        r_s1 = c.post("/api/panels/next-qr-serial", json={"reserve": True}).get_json()
        r_s2 = c.post("/api/panels/next-qr-serial", json={"reserve": True}).get_json()
        assert r_s1["ok"] and r_s2["ok"]
        m1 = re.match(r"^(\d{3,}) LV PANEL$", r_s1["qr_serial_code"])
        m2 = re.match(r"^(\d{3,}) LV PANEL$", r_s2["qr_serial_code"])
        assert m1 and m2
        assert int(m2.group(1)) == int(m1.group(1)) + 1
        assert r_s2["qr_image"].startswith("data:image/png;base64,")
