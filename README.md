## Portfolio website + chatbot

This repo contains:
- **Frontend**: React + Vite + Tailwind (multi-page portfolio)
- **Backend**: FastAPI wrapping the existing RAG chatbot and serving portfolio data

### Run backend

```bash
.\venv\Scripts\python -m ensurepip --upgrade
.\venv\Scripts\python -m pip install -r .\backend\requirements.txt
.\venv\Scripts\python -m uvicorn backend.app:app --reload --port 8000
```

### Run frontend

```bash
cd .\frontend
npm install
npm run dev
```

Open the site at `http://localhost:5173/`.

### Notes
- The pages and chatbot both pull facts from `data/portfolio_data.json`.
- The chat widget is **bottom-right**, **open by default**, and can be minimized (state persists).
