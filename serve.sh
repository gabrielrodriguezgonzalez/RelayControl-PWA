#!/data/user/0/ai.antigem/files/usr/bin/bash
# Servir la PWA en http://localhost:8080 (origen seguro para Web Bluetooth y service worker)
cd "$(dirname "$0")" || exit 1
PORT="${1:-8080}"
echo "Abre en Chrome: http://localhost:$PORT"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
