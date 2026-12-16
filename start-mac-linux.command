#!/bin/sh
D="$(cd "$(dirname "$0")" && pwd)"
cd "$D" || exit 1
exec python3 "اجرای_چت_آفلاین.py"
