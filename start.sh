#!/usr/bin/env bash
# CyberWare - Warehouse Intelligence System Startup Script

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "  ⬡  CYBERWARE INTELLIGENCE SYSTEM v2.0"
echo "  ==========================================="
echo ""

# Backend
echo "  [1/2] Starting API server..."
cd "$ROOT_DIR/backend"
pip install -r requirements.txt -q 2>/dev/null || true
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload > /tmp/cyberware-backend.log 2>&1 &
BACKEND_PID=$!
echo "        API running on http://localhost:8000  (PID $BACKEND_PID)"

# Wait for backend
sleep 3
curl -s http://localhost:8000/health > /dev/null 2>&1 && echo "        API health check: OK" || echo "        API health check: pending..."

# Frontend
echo ""
echo "  [2/2] Starting frontend..."
cd "$ROOT_DIR/frontend"
npm install --silent 2>/dev/null || true
npx vite --port 3000 > /tmp/cyberware-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "        UI running on http://localhost:3000  (PID $FRONTEND_PID)"

echo ""
echo "  ==========================================="
echo "  SYSTEM ONLINE"
echo "  · Dashboard:   http://localhost:3000"
echo "  · API Docs:    http://localhost:8000/docs"
echo "  · AI Queries:  set ANTHROPIC_API_KEY in env"
echo "  ==========================================="
echo ""
echo "  Press Ctrl+C to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '  System shutdown.'" INT TERM
wait
