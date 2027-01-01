import hashlib, shutil, sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app import create_app, get_db_session
from app.models.operations_extended import MediaAsset
from app.services.image_compressor import compress_image_and_make_thumb

dry = "--dry-run" in sys.argv
app = create_app()

with app.app_context():
    up = Path(app.config.get("UPLOAD_FOLDER") or (ROOT / "uploads")).resolve()
    if not up.exists():
        print("No uploads dir:", up)
        sys.exit(0)

    if not dry:
        bkp = Path("/sdcard/Download/JADE_PROJECT_BACKUPS")
        if not bkp.exists():
            bkp = ROOT / "backups"
        bkp.mkdir(parents=True, exist_ok=True)
        arc = bkp / f"uploads_bkp_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.make_archive(str(arc), "gztar", str(up.parent), up.name)
        print("Backup saved:", f"{arc}.tar.gz")

    db = get_db_session()
    before = after = count = skipped = 0

    for a in db.query(MediaAsset).all():
        rel = str(a.stored_rel_path or "").lstrip("/")
        fp = (up / rel).resolve()
        if not rel or not fp.is_file():
            skipped += 1
            continue
        raw = fp.read_bytes()
        sz = len(raw)
        th = fp.with_name(f"{fp.stem}_thumb.webp")
        if fp.suffix.lower() == ".webp" and th.is_file() and sz <= 350 * 1024:
            before += sz
            after += sz
            skipped += 1
            continue

        c = compress_image_and_make_thumb(raw, fp.suffix.lower(), a.mime_type or "image/jpeg")
        if not c["compressed"]:
            before += sz
            after += sz
            skipped += 1
            continue

        fb = c["full_bytes"]
        use_new = (len(fb) < sz) or (fp.suffix.lower() != ".webp" and sz > 200 * 1024)
        nsz = len(fb) if use_new else sz
        before += sz
        after += nsz
        count += 1

        if dry:
            print(f"[DRY] {rel}: {sz//1024}KB -> {nsz//1024}KB")
            continue

        if c["thumb_bytes"]:
            th.write_bytes(c["thumb_bytes"])
        if use_new:
            nrel = str(Path(rel).with_suffix(".webp")).replace("\\", "/")
            dst = (up / nrel).resolve()
            dst.write_bytes(fb)
            a.stored_rel_path = nrel
            a.mime_type = "image/webp"
            a.size_bytes = len(fb)
            a.sha256_hex = hashlib.sha256(fb).hexdigest()
            db.commit()
            if fp != dst and fp.exists():
                fp.unlink()

    print(f"Done (dry={dry}) | Updated: {count} | Skipped: {skipped} | {before/1048576:.2f}MB -> {after/1048576:.2f}MB")
