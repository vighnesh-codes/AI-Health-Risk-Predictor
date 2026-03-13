@echo off
echo Starting AI Clinic Backend (FastAPI)...
start cmd /k "python -m uvicorn backend.app:app --reload --port 8000"

echo Starting AI Clinic Frontend (Vite)...
start cmd /k "cd frontend && npm run dev"

echo Both servers are starting in separate windows.
echo Frontend will be accessible at http://localhost:5173
echo Backend will be accessible at http://localhost:8000
