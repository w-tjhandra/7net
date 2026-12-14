#!/usr/bin/env bash
# Startup script for Seven.net — runs backend (FastAPI) + frontend (React CRA)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_LOG="$ROOT_DIR/.run-backend.log"
FRONTEND_LOG="$ROOT_DIR/.run-frontend.log"

echo "==> Seven.net startup"
echo "Root: $ROOT_DIR"

# --- Pastikan MongoDB berjalan ---
if ! docker ps --format '{{.Names}}' | grep -q '^7net-mongo$'; then
  echo "==> MongoDB container tidak ditemukan, mencoba nyalakan..."
  if [ -f "$ROOT_DIR/compose.mongodb.yml" ]; then
    docker compose -f "$ROOT_DIR/compose.mongodb.yml" up -d
  else
    echo "WARNING: compose.mongodb.yml tidak ditemukan. Pastikan MongoDB sudah berjalan di port 27017."
  fi
else
  echo "==> MongoDB container '7net-mongo' sudah berjalan."
fi

# --- Backend ---
echo "==> Memeriksa virtual environment Python..."
if [ ! -d "$BACKEND_DIR/venv" ]; then
  echo "==> Membuat venv dan menginstall dependensi backend..."
  python3 -m venv "$BACKEND_DIR/venv"
  "$BACKEND_DIR/venv/bin/pip" install -r "$BACKEND_DIR/requirements.txt"
fi

if ! pgrep -f "uvicorn server:app" > /dev/null 2>&1; then
  echo "==> Menjalankan backend di http://127.0.0.1:8001 ..."
  cd "$BACKEND_DIR"
  nohup ./venv/bin/uvicorn server:app --port 8001 --host 127.0.0.1 > "$BACKEND_LOG" 2>&1 &
  echo $! > "$ROOT_DIR/.run-backend.pid"
else
  echo "==> Backend sudah berjalan."
fi

# Tunggu backend siap
i=0
while [ $i -lt 30 ]; do
  if curl -sf http://127.0.0.1:8001/api/health > /dev/null 2>&1; then
    echo "==> Backend siap."
    break
  fi
  i=$((i + 1))
  sleep 1
done

# --- Frontend ---
echo "==> Memeriksa node_modules frontend..."
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "==> Menginstall dependensi frontend npm install..."
  cd "$FRONTEND_DIR"
  npm install
fi

if ! pgrep -f "react-scripts|webpack-dev-server" > /dev/null 2>&1; then
  echo "==> Menjalankan frontend di http://localhost:3000 ..."
  cd "$FRONTEND_DIR"
  nohup npm start > "$FRONTEND_LOG" 2>&1 &
  echo $! > "$ROOT_DIR/.run-frontend.pid"
else
  echo "==> Frontend sudah berjalan."
fi

echo ""
echo "==> Selesai."
echo "   Frontend : http://localhost:3000"
echo "   Backend  : http://127.0.0.1:8001/api/health"
echo "   Logs     : $BACKEND_LOG , $FRONTEND_LOG"
echo ""
echo "Untuk menghentikan: ./stop.sh"
