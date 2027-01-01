import os, glob, pathlib, re, sqlite3, py_compile

# 1) تغيير الرمز 🐍 إلى ⚡ وتفعيل wake-lock في أمر jade
for fp in [os.path.expandvars("$PREFIX/bin/jade"), os.path.expandvars("$PREFIX/bin/Jade")]:
    p = pathlib.Path(fp)
    if p.exists():
        t = p.read_text(encoding="utf-8").replace("🐍", "⚡")
        if "termux-wake-lock" not in t and t.startswith("#!"):
            t = t.replace("\n", "\ntermux-wake-lock 2>/dev/null || true\n", 1)
        p.write_text(t, encoding="utf-8")
        print("[OK] Updated:", fp)

# 2) تفعيل SQLite WAL Mode وتصفير جداول الحظر
c = sqlite3.connect("instance/jade_cairo_panels.db")
c.execute("PRAGMA journal_mode=WAL;")
c.execute("PRAGMA synchronous=NORMAL;")
c.execute("PRAGMA cache_size=-32000;")
for tbl in ["ip_rate_limit_states", "login_security_states", "admin_pin_security_states"]:
    try:
        c.execute(f"DELETE FROM {tbl}")
    except Exception:
        pass
c.commit()
print("[OK] SQLite mode:", c.execute("PRAGMA journal_mode;").fetchone()[0])
c.close()

# 3) رفع مسارات Waitress إلى 16 ورفع حدود قفل الدخول
for fp in glob.glob("app/**/*.py", recursive=True):
    p = pathlib.Path(fp)
    orig = p.read_text(encoding="utf-8", errors="ignore")
    t = re.sub(r"(threads\s*=\s*)(?:4|6|8)\b", r"\g<1>16", orig)
    t = re.sub(r"(failed_attempts\s*>=\s*)(?:3|4|5)\b", r"\g<1>50", t)
    t = re.sub(r"((?:MAX|LOGIN|LOCKOUT|RATE_LIMIT|IP_RATE)[A-Z0-9_]*(?:ATTEMPTS|REQUESTS|THRESHOLD|LIMIT)\s*=\s*)\d+", r"\g<1>250", t)
    if t != orig:
        p.write_text(t, encoding="utf-8")
        try:
            py_compile.compile(str(p), doraise=True)
            print("[OK] Patched:", fp)
        except Exception:
            p.write_text(orig, encoding="utf-8")

print("DONE_ALL")
