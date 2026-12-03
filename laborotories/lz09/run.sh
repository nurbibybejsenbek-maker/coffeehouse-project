#!/usr/bin/env bash
# №9 зертханалық жұмыс: орта → нәтижелерді жасау → тексеру → Dashboard-ты іске қосу.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt
fi

.venv/bin/python scripts/build.py
.venv/bin/python scripts/verify.py

PORT="${PORT:-8090}"
echo
echo "Dashboard: http://127.0.0.1:${PORT}/dashboard/  (тоқтату: Ctrl+C)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
