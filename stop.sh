#!/usr/bin/env bash
# Stop script for Seven.net — menghentikan backend dan frontend
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "$ROOT_DIR/.run-backend.pid" ]; then
  PID=$(cat "$ROOT_DIR/.run-backend.pid")
  if kill -0 "$PID" 2>/dev/null; then
    echo "==> Menghentikan backend (PID $PID)..."
    kill "$PID" 2>/dev/null || true
  fi
  rm -f "$ROOT_DIR/.run-backend.pid"
fi

if [ -f "$ROOT_DIR/.run-frontend.pid" ]; then
  PID=$(cat "$ROOT_DIR/.run-frontend.pid")
  if kill -0 "$PID" 2>/dev/null; then
    echo "==> Menghentikan frontend (PID $PID)..."
    kill "$PID" 2>/dev/null || true
  fi
  rm -f "$ROOT_DIR/.run-frontend.pid"
fi

echo "==> Selesai. Semua layanan Seven.net telah dihentikan."
