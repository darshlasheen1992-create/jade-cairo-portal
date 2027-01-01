#!/data/data/com.termux/files/usr/bin/bash
cd ~/JADE_CAIRO_PANELS
export DATABASE_URL="sqlite:////data/data/com.termux/files/home/JADE_CAIRO_PANELS/instance/jade_cairo_panels.db"
exec "/data/data/com.termux/files/home/.venvs/jade-cairo-panels-py314/bin/python3" wsgi.py
