"""JADE v125 — Permanent Phone Installation Link (/install + GitHub Pages 24/7 APK & PWA)."""
from __future__ import annotations

import base64
import hashlib
import io
import json
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

permanent_install_bp_v125 = None

INSTALL_TEMPLATE_V125 = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">\n  <meta name="theme-color" content="#0A3977">\n  <meta name="apple-mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n  <meta name="apple-mobile-web-app-title" content="JADE Panels">\n  <title>تثبيت تطبيق JADE TEXTILE CAIRO</title>\n  <link rel="manifest" href="__MANIFEST_HREF__">\n  <link rel="icon" type="image/png" href="__ICON192_HREF__">\n  <link rel="apple-touch-icon" href="__ICON192_HREF__">\n  <style>\n    :root {\n      --navy-dark: #07234B;\n      --navy-main: #0D448C;\n      --orange: #EA6A15;\n      --surface: #FFFFFF;\n      --muted: #52657E;\n    }\n    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }\n    body {\n      min-height: 100vh;\n      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;\n      background: linear-gradient(160deg, #061C3D 0%, #0C3B7C 55%, #082957 100%);\n      color: #10243E;\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      padding: 18px 14px 28px;\n    }\n    .shell {\n      width: 100%;\n      max-width: 430px;\n      background: var(--surface);\n      border-radius: 26px;\n      overflow: hidden;\n      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);\n      border: 1px solid rgba(255, 255, 255, 0.18);\n    }\n    .hero {\n      background: linear-gradient(180deg, #092F64 0%, #0F4996 100%);\n      color: #FFFFFF;\n      padding: 24px 20px 20px;\n      text-align: center;\n      border-bottom: 4px solid var(--orange);\n    }\n    .app-icon {\n      width: 82px;\n      height: 82px;\n      border-radius: 20px;\n      background: #0F459A;\n      border: 2.5px solid rgba(255, 255, 255, 0.85);\n      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3);\n      margin: 0 auto 12px;\n      display: block;\n      object-fit: cover;\n    }\n    .badge {\n      display: inline-block;\n      background: rgba(255, 255, 255, 0.15);\n      border: 1px solid rgba(255, 255, 255, 0.3);\n      color: #DBEAFE;\n      font-size: 11.5px;\n      font-weight: 800;\n      padding: 4px 12px;\n      border-radius: 999px;\n      margin-bottom: 8px;\n    }\n    .hero h1 {\n      font-size: 19px;\n      font-weight: 900;\n      letter-spacing: 0.2px;\n      margin-bottom: 4px;\n    }\n    .hero p {\n      font-size: 12.8px;\n      color: #BFDBFE;\n      font-weight: 700;\n    }\n    .body {\n      padding: 18px 18px 20px;\n    }\n    .btn-primary {\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      gap: 10px;\n      width: 100%;\n      padding: 15px 16px;\n      border-radius: 16px;\n      border: none;\n      background: linear-gradient(180deg, #F37820 0%, #DC5B0B 100%);\n      color: #FFFFFF;\n      font-size: 16px;\n      font-weight: 900;\n      font-family: inherit;\n      text-decoration: none;\n      cursor: pointer;\n      box-shadow: 0 8px 20px rgba(234, 106, 21, 0.32);\n      transition: transform 0.12s ease;\n      margin-bottom: 10px;\n    }\n    .btn-primary:active, .btn-secondary:active, .btn-outline:active {\n      transform: scale(0.97);\n    }\n    .btn-secondary {\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      gap: 9px;\n      width: 100%;\n      padding: 13px 16px;\n      border-radius: 15px;\n      border: none;\n      background: #0B4693;\n      color: #FFFFFF;\n      font-size: 14.5px;\n      font-weight: 800;\n      font-family: inherit;\n      text-decoration: none;\n      cursor: pointer;\n      box-shadow: 0 5px 14px rgba(11, 70, 147, 0.22);\n      margin-bottom: 10px;\n    }\n    .btn-outline {\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      gap: 8px;\n      width: 100%;\n      padding: 11px 14px;\n      border-radius: 13px;\n      border: 1.5px solid #CBD5E1;\n      background: #F8FAFC;\n      color: #0F294A;\n      font-size: 13.5px;\n      font-weight: 800;\n      font-family: inherit;\n      text-decoration: none;\n      cursor: pointer;\n    }\n    .steps-box {\n      background: #F1F5F9;\n      border: 1px solid #DCE5F2;\n      border-radius: 15px;\n      padding: 12px 14px;\n      margin: 12px 0 14px;\n      font-size: 12.8px;\n      line-height: 1.65;\n      color: #1E3A5F;\n    }\n    .steps-box strong {\n      color: #0A3977;\n      display: block;\n      margin-bottom: 4px;\n      font-size: 13.3px;\n    }\n    .ios-box {\n      display: none;\n      background: #EFF6FF;\n      border: 1.5px solid #93C5FD;\n      border-radius: 16px;\n      padding: 13px 14px;\n      margin-bottom: 12px;\n      font-size: 13px;\n      line-height: 1.7;\n      color: #0F294A;\n    }\n    .row-2 {\n      display: grid;\n      grid-template-columns: 1fr 1fr;\n      gap: 8px;\n      margin-top: 10px;\n    }\n    .url-pill {\n      margin-top: 14px;\n      padding: 9px 11px;\n      border-radius: 11px;\n      background: #F8FAFC;\n      border: 1px dashed #CBD5E1;\n      font-family: ui-monospace, Consolas, monospace;\n      font-size: 11.2px;\n      color: #334155;\n      text-align: center;\n      direction: ltr;\n      word-break: break-all;\n    }\n    .toast {\n      position: fixed;\n      bottom: 20px;\n      left: 50%;\n      transform: translateX(-50%);\n      background: #0F172A;\n      color: #FFFFFF;\n      padding: 10px 18px;\n      border-radius: 999px;\n      font-size: 13px;\n      font-weight: 800;\n      box-shadow: 0 8px 24px rgba(0,0,0,0.3);\n      display: none;\n      z-index: 9999;\n    }\n  </style>\n</head>\n<body>\n  <div class="shell">\n    <div class="hero">\n      <img class="app-icon" src="__ICON192_HREF__" alt="JADE Icon">\n      <span class="badge">✓ رابط التثبيت الرسمي الثابت والدائم</span>\n      <h1>JADE TEXTILE CAIRO</h1>\n      <p>ELECTRICAL PANELS • نظام اللوحات الكهربائية</p>\n    </div>\n\n    <div class="body">\n      <!-- iOS / iPhone Dedicated Instructions -->\n      <div id="ios-install-card" class="ios-box">\n        <strong style="display:block;color:#0A3D7A;font-size:14px;margin-bottom:4px;">📱 تثبيت التطبيق على الآيفون (iPhone / iPad):</strong>\n        1. اضغط على زر المشاركة <b>(Share ⬆️)</b> أسفل متصفح Safari.<br>\n        2. اختر <b>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</b> ثم اضغط <b>إضافة</b>؛ ستظهر أيقونة التطبيق الرسمية على هاتفك بعنوان ثابت للأبد.\n      </div>\n\n      <!-- Android Primary APK Download & Install -->\n      <a id="btn-apk-dl" class="btn-primary" href="__APK_HREF__" download="JADE_CAIRO_PANELS.apk">\n        <span>📦</span>\n        <span>تثبيت تطبيق الأندرويد (APK)</span>\n      </a>\n\n      <!-- Native PWA Install Button (Chrome / Edge / Samsung) -->\n      <button type="button" id="btn-pwa-install" class="btn-secondary" style="display:none;" onclick="triggerPwaInstall()">\n        <span>📲</span>\n        <span>تثبيت فوري على الشاشة الرئيسية</span>\n      </button>\n\n      <div id="android-steps" class="steps-box">\n        <strong>خطوات التثبيت السريع على الأندرويد (مرة واحدة فقط):</strong>\n        1. اضغط الزر البرتقالي أعلاه لتنزيل ملف <b>JADE_CAIRO_PANELS.apk</b> ثم اضغط <b>فتح</b>.<br>\n        2. اختر <b>تثبيت</b> (وإذا ظهرت نافذة فحص Play Protect المعتادة اضغط <b>مزيد من التفاصيل ← التثبيت على أي حال</b>).<br>\n        3. التطبيق يتصل بالسيرفر تلقائياً من أي شبكة في العالم ولا يحتاج إعادة تثبيت أبداً.\n      </div>\n\n      <a class="btn-outline" href="__OPEN_APP_HREF__">\n        <span>🚀</span>\n        <span>فتح النظام مباشرة في المتصفح</span>\n      </a>\n\n      <div class="row-2">\n        <button type="button" class="btn-outline" onclick="copyInstallUrl()">🔗 نسخ رابط التثبيت</button>\n        <button type="button" class="btn-outline" onclick="shareInstallUrl()">💬 إرسال على واتساب</button>\n      </div>\n\n      <div class="url-pill" id="perm-url-box">__PERMANENT_INSTALL_URL__</div>\n    </div>\n  </div>\n\n  <div id="toast" class="toast"></div>\n\n  <script>\n    var PERM_URL = "__PERMANENT_INSTALL_URL__";\n    var deferredPrompt = null;\n\n    function showMsg(txt) {\n      var t = document.getElementById("toast");\n      t.textContent = txt;\n      t.style.display = "block";\n      clearTimeout(t._tm);\n      t._tm = setTimeout(function () { t.style.display = "none"; }, 3000);\n    }\n\n    // Detect iPhone / iPad\n    var ua = navigator.userAgent || "";\n    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);\n    if (isIOS) {\n      document.getElementById("ios-install-card").style.display = "block";\n      document.getElementById("android-steps").style.display = "none";\n      document.getElementById("btn-apk-dl").style.display = "none";\n    }\n\n    // Register permanent-scope Service Worker for PWA installability\n    if ("serviceWorker" in navigator) {\n      navigator.serviceWorker.register("__SW_HREF__", { scope: "__SW_SCOPE__" }).catch(function () {});\n    }\n\n    window.addEventListener("beforeinstallprompt", function (e) {\n      e.preventDefault();\n      deferredPrompt = e;\n      document.getElementById("btn-pwa-install").style.display = "flex";\n    });\n\n    function triggerPwaInstall() {\n      if (!deferredPrompt) return;\n      deferredPrompt.prompt();\n      deferredPrompt.userChoice.then(function () {\n        deferredPrompt = null;\n        document.getElementById("btn-pwa-install").style.display = "none";\n      });\n    }\n\n    function copyInstallUrl() {\n      var url = PERM_URL || window.location.href;\n      if (navigator.clipboard && navigator.clipboard.writeText) {\n        navigator.clipboard.writeText(url).then(function () {\n          showMsg("✓ تم نسخ رابط التثبيت الثابت");\n        });\n      } else {\n        window.prompt("انسخ رابط التثبيت الثابت:", url);\n      }\n    }\n\n    function shareInstallUrl() {\n      var url = PERM_URL || window.location.href;\n      var msg = "📲 رابط تثبيت تطبيق JADE TEXTILE CAIRO الرسمي الثابت على الهاتف:\\n" + url;\n      if (navigator.share) {\n        navigator.share({ title: "تثبيت تطبيق JADE CAIRO PANELS", text: msg, url: url }).catch(function () {});\n      } else {\n        window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");\n      }\n    }\n  </script>\n</body>\n</html>\n'


def _project_root() -> Path:
    try:
        from flask import current_app
        return Path(current_app.root_path).resolve().parent
    except Exception:
        return Path.cwd()


def find_apk_bytes(root: Path | None = None) -> bytes:
    base = root or _project_root()
    candidates = [
        base / "instance" / "JADE_CAIRO_PANELS.apk",
        Path("/sdcard/Download/JADE_CAIRO_PANELS.apk"),
        base / "static" / "JADE_CAIRO_PANELS.apk",
    ]
    for c in candidates:
        try:
            if c.is_file() and c.stat().st_size > 4096:
                return c.read_bytes()
        except Exception:
            pass
    # Try building fresh APK via apk_builder_v122 if present
    try:
        from app.services import apk_builder_v122 as ab
        for fn_name in ("ensure_smart_apk_built", "build_smart_apk", "generate_smart_apk"):
            fn = getattr(ab, fn_name, None)
            if callable(fn):
                res = fn()
                if isinstance(res, (bytes, bytearray)) and len(res) > 4096:
                    return bytes(res)
                if isinstance(res, (str, Path)) and Path(res).is_file():
                    return Path(res).read_bytes()
    except Exception:
        pass
    return b""


def _raw_apk_png_fallback(apk_bytes: bytes) -> bytes:
    if apk_bytes:
        try:
            with zipfile.ZipFile(io.BytesIO(apk_bytes), "r") as zf:
                pngs = [zf.read(n) for n in zf.namelist() if n.lower().endswith(".png")]
                if pngs:
                    return max(pngs, key=len)
        except Exception:
            pass
    import struct, zlib
    def _chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xffffffff)
    w = h = 192
    raw = b"".join(b"\x00" + (b"\x0f\x45\x9a\xff" * w) for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", struct.pack("!IIBBBBB", w, h, 8, 6, 0, 0, 0)) + _chunk(b"IDAT", zlib.compress(raw, 6)) + _chunk(b"IEND", b"")


def build_official_icons_png(root: Path, apk_bytes: bytes = b"") -> tuple[bytes, bytes]:
    """Extract official JADE icon from APK or static assets and return (192x192, 512x512) PNGs."""
    try:
        from PIL import Image, ImageDraw
    except Exception:
        fb = _raw_apk_png_fallback(apk_bytes)
        return fb, fb

    src_img = None
    # 1. Extract largest PNG icon inside JADE_CAIRO_PANELS.apk
    if apk_bytes:
        try:
            with zipfile.ZipFile(io.BytesIO(apk_bytes), "r") as zf:
                png_names = [n for n in zf.namelist() if n.lower().endswith(".png")]
                best_bytes = b""
                for n in png_names:
                    b = zf.read(n)
                    if len(b) > len(best_bytes):
                        best_bytes = b
                if best_bytes:
                    src_img = Image.open(io.BytesIO(best_bytes)).convert("RGBA")
        except Exception:
            src_img = None

    # 2. Check static/ icons if APK didn't yield one
    if src_img is None:
        for p in sorted((root / "static").rglob("*.png")) if (root / "static").exists() else []:
            if any(k in p.name.lower() for k in ("icon", "logo")):
                try:
                    im = Image.open(p).convert("RGBA")
                    if im.width >= 96 and abs(im.width - im.height) <= 16:
                        src_img = im
                        break
                except Exception:
                    pass

    # 3. Clean fallback official Navy + Orange emblem
    if src_img is None:
        src_img = Image.new("RGBA", (512, 512), (15, 69, 154, 255))
        dr = ImageDraw.Draw(src_img)
        dr.rounded_rectangle((28, 28, 484, 484), radius=96, outline=(242, 152, 22, 255), width=18)
        dr.polygon([(285, 96), (165, 276), (255, 276), (225, 416), (355, 232), (262, 232)], fill=(242, 152, 22, 255))

    out = []
    for sz in (192, 512):
        resized = src_img.resize((sz, sz), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        resized.save(buf, format="PNG")
        out.append(buf.getvalue())
    return out[0], out[1]


def render_install_html(
    *,
    permanent_url: str,
    apk_href: str,
    manifest_href: str,
    icon192_href: str,
    sw_href: str,
    sw_scope: str,
    open_app_href: str,
) -> str:
    html = INSTALL_TEMPLATE_V125
    replacements = {
        "__PERMANENT_INSTALL_URL__": permanent_url,
        "__APK_HREF__": apk_href,
        "__MANIFEST_HREF__": manifest_href,
        "__ICON192_HREF__": icon192_href,
        "__SW_HREF__": sw_href,
        "__SW_SCOPE__": sw_scope,
        "__OPEN_APP_HREF__": open_app_href,
    }
    for k, v in replacements.items():
        html = html.replace(k, v)
    return html


def publish_permanent_install_to_github(root: Path) -> tuple[bool, str, str]:
    """Push JADE_CAIRO_PANELS.apk + /install/ + PWA assets to GitHub Pages repo."""
    cfg_path = root / "instance" / "permanent_portal_v120.json"
    if not cfg_path.exists():
        return False, "permanent_portal_v120.json not found", ""

    cfg = json.loads(cfg_path.read_text("utf-8", "ignore"))
    token = str(cfg.get("github_token") or "").strip()
    owner = str(cfg.get("github_owner") or "").strip()
    repo = str(cfg.get("github_repo") or "").strip()
    pages_base = str(cfg.get("github_pages_url") or f"https://{owner}.github.io/{repo}/").strip()
    if not pages_base.endswith("/"):
        pages_base += "/"

    if not (token and owner and repo):
        return False, "missing_github_config", pages_base

    apk_bytes = find_apk_bytes(root)
    if not apk_bytes:
        return False, "apk_not_found", pages_base

    icon192, icon512 = build_official_icons_png(root, apk_bytes)
    repo_subpath = f"/{repo}/"
    perm_install_url = f"{pages_base}install/"

    install_html = render_install_html(
        permanent_url=perm_install_url,
        apk_href="../JADE_CAIRO_PANELS.apk",
        manifest_href="../manifest-pwa.json",
        icon192_href="icon-192.png",
        sw_href="../sw-pwa.js",
        sw_scope=repo_subpath,
        open_app_href="../",
    ).encode("utf-8")

    manifest_json = json.dumps(
        {
            "id": repo_subpath,
            "name": "JADE TEXTILE CAIRO — ELECTRICAL PANELS",
            "short_name": "JADE Panels",
            "description": "نظام إدارة وفحص اللوحات الكهربائية — JADE TEXTILE CAIRO",
            "lang": "ar",
            "dir": "rtl",
            "start_url": repo_subpath,
            "scope": repo_subpath,
            "display": "standalone",
            "orientation": "portrait",
            "background_color": "#07234B",
            "theme_color": "#0A3977",
            "icons": [
                {
                    "src": f"{repo_subpath}install/icon-192.png",
                    "sizes": "192x192",
                    "type": "image/png",
                    "purpose": "any maskable",
                },
                {
                    "src": f"{repo_subpath}install/icon-512.png",
                    "sizes": "512x512",
                    "type": "image/png",
                    "purpose": "any maskable",
                },
            ],
        },
        ensure_ascii=False,
        indent=2,
    ).encode("utf-8")

    # Network-only pass-through SW so Chrome enables native PWA install while NEVER caching stale redirect URLs
    sw_pwa_js = (
        "self.addEventListener('install', function() { self.skipWaiting(); });\n"
        "self.addEventListener('activate', function(e) { e.waitUntil(self.clients.claim()); });\n"
        "self.addEventListener('fetch', function(e) {\n"
        "  if (e.request.method !== 'GET') return;\n"
        "  e.respondWith(fetch(e.request));\n"
        "});\n"
    ).encode("utf-8")

    files_to_push: dict[str, bytes] = {
        "JADE_CAIRO_PANELS.apk": apk_bytes,
        "install/index.html": install_html,
        "install/icon-192.png": icon192,
        "install/icon-512.png": icon512,
        "manifest-pwa.json": manifest_json,
        "sw-pwa.js": sw_pwa_js,
    }

    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "JadeCairoPanels-v125",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    def gh_req(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:
        url = f"https://api.github.com/repos/{owner}/{repo}{path}"
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                raw = r.read().decode("utf-8", "ignore")
                return r.status, (json.loads(raw) if raw else {})
        except urllib.error.HTTPError as he:
            raw = he.read().decode("utf-8", "ignore")
            try:
                parsed = json.loads(raw) if raw else {}
            except Exception:
                parsed = {"message": raw[:200]}
            return he.code, parsed

    # Detect GitHub Pages branch
    branch = "main"
    st_pg, pg_info = gh_req("GET", "/pages")
    if st_pg == 200 and isinstance(pg_info.get("source"), dict):
        branch = pg_info["source"].get("branch") or branch
    else:
        st_rp, rp_info = gh_req("GET", "")
        if st_rp == 200 and rp_info.get("default_branch"):
            branch = rp_info["default_branch"]

    # Check local sha hash cache so we don't re-push identical bytes unnecessarily on future restarts
    apk_sha256 = hashlib.sha256(apk_bytes).hexdigest()[:16]

    # Try single atomic Git Tree commit first (1 GitHub Pages build instead of 6!)
    st_ref, ref_info = gh_req("GET", f"/git/ref/heads/{branch}")
    if st_ref == 200 and isinstance(ref_info.get("object"), dict):
        base_commit_sha = ref_info["object"]["sha"]
        st_cm, cm_info = gh_req("GET", f"/git/commits/{base_commit_sha}")
        if st_cm == 200 and isinstance(cm_info.get("tree"), dict):
            base_tree_sha = cm_info["tree"]["sha"]
            tree_items = []
            all_blobs_ok = True
            for rel_path, content_bytes in files_to_push.items():
                st_b, b_info = gh_req(
                    "POST",
                    "/git/blobs",
                    {
                        "content": base64.b64encode(content_bytes).decode("ascii"),
                        "encoding": "base64",
                    },
                )
                if st_b not in (200, 201) or not b_info.get("sha"):
                    all_blobs_ok = False
                    break
                tree_items.append({
                    "path": rel_path,
                    "mode": "100644",
                    "type": "blob",
                    "sha": b_info["sha"],
                })
            if all_blobs_ok:
                st_tr, tr_info = gh_req(
                    "POST",
                    "/git/trees",
                    {"base_tree": base_tree_sha, "tree": tree_items},
                )
                if st_tr in (200, 201) and tr_info.get("sha"):
                    new_tree_sha = tr_info["sha"]
                    if new_tree_sha == base_tree_sha:
                        # Already 100% up-to-date on GitHub!
                        cfg["permanent_install_url"] = perm_install_url
                        cfg["permanent_apk_url"] = f"{pages_base}JADE_CAIRO_PANELS.apk"
                        cfg["last_apk_sha256"] = apk_sha256
                        cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
                        return True, "already_up_to_date", perm_install_url
                    st_nc, nc_info = gh_req(
                        "POST",
                        "/git/commits",
                        {
                            "message": f"Publish permanent mobile install page & APK ({apk_sha256})",
                            "tree": new_tree_sha,
                            "parents": [base_commit_sha],
                        },
                    )
                    if st_nc in (200, 201) and nc_info.get("sha"):
                        st_up, _ = gh_req(
                            "PATCH",
                            f"/git/refs/heads/{branch}",
                            {"sha": nc_info["sha"], "force": False},
                        )
                        if st_up == 200:
                            cfg["permanent_install_url"] = perm_install_url
                            cfg["permanent_apk_url"] = f"{pages_base}JADE_CAIRO_PANELS.apk"
                            cfg["last_apk_sha256"] = apk_sha256
                            cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
                            return True, "published_atomic_commit", perm_install_url

    # Fallback: Sequential Contents API PUT
    for rel_path, content_bytes in files_to_push.items():
        st_get, get_info = gh_req("GET", f"/contents/{rel_path}?ref={branch}")
        put_body = {
            "message": f"Update {rel_path} (v125)",
            "content": base64.b64encode(content_bytes).decode("ascii"),
            "branch": branch,
        }
        if st_get == 200 and isinstance(get_info, dict) and get_info.get("sha"):
            put_body["sha"] = get_info["sha"]
        st_put, put_info = gh_req("PUT", f"/contents/{rel_path}", put_body)
        if st_put not in (200, 201):
            return False, f"put_failed_{rel_path}_{st_put}", perm_install_url

    cfg["permanent_install_url"] = perm_install_url
    cfg["permanent_apk_url"] = f"{pages_base}JADE_CAIRO_PANELS.apk"
    cfg["last_apk_sha256"] = apk_sha256
    cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    return True, "published_contents_api", perm_install_url


def _read_permanent_install_url(root: Path) -> str:
    try:
        cfg_path = root / "instance" / "permanent_portal_v120.json"
        if cfg_path.exists():
            cfg = json.loads(cfg_path.read_text("utf-8", "ignore"))
            if cfg.get("permanent_install_url"):
                return str(cfg["permanent_install_url"])
            if cfg.get("github_pages_url"):
                base = str(cfg["github_pages_url"]).rstrip("/") + "/"
                return f"{base}install/"
    except Exception:
        pass
    return "/install"


def _build_blueprint_v125():
    global permanent_install_bp_v125
    if permanent_install_bp_v125 is not None:
        return permanent_install_bp_v125
    from flask import Blueprint, Response, jsonify

    bp = Blueprint("jade_permanent_install_v125", __name__)

    @bp.get("/install")
    @bp.get("/install/")
    def serve_local_install_page_v125():
        root = _project_root()
        perm_url = _read_permanent_install_url(root)
        html = render_install_html(
            permanent_url=perm_url,
            apk_href="/JADE_CAIRO_PANELS.apk",
            manifest_href="/static/manifest.json",
            icon192_href="/install/icon-192.png",
            sw_href="/sw.js",
            sw_scope="/",
            open_app_href="/",
        )
        return Response(html, status=200, mimetype="text/html; charset=utf-8")

    @bp.get("/JADE_CAIRO_PANELS.apk")
    def serve_direct_apk_v125():
        apk_bytes = find_apk_bytes()
        if not apk_bytes:
            return jsonify({"error": "apk_not_found"}), 404
        resp = Response(
            apk_bytes,
            status=200,
            mimetype="application/vnd.android.package-archive",
        )
        resp.headers["Content-Disposition"] = 'attachment; filename="JADE_CAIRO_PANELS.apk"'
        resp.headers["Content-Length"] = str(len(apk_bytes))
        resp.headers["Cache-Control"] = "no-cache"
        return resp

    @bp.get("/install/icon-192.png")
    def serve_install_icon192_v125():
        root = _project_root()
        i192, _ = build_official_icons_png(root, find_apk_bytes(root))
        return Response(i192, status=200, mimetype="image/png")

    @bp.get("/install/icon-512.png")
    def serve_install_icon512_v125():
        root = _project_root()
        _, i512 = build_official_icons_png(root, find_apk_bytes(root))
        return Response(i512, status=200, mimetype="image/png")

    permanent_install_bp_v125 = bp
    return bp


def register_permanent_install_v125(app) -> None:
    if app is not None and "jade_permanent_install_v125" not in app.blueprints:
        app.register_blueprint(_build_blueprint_v125())
