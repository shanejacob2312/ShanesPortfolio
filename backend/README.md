## Backend (FastAPI)

### Setup
From the repo root:

```bash
.\venv\Scripts\python -m pip install -r .\backend\requirements.txt
```

### Run

```bash
.\venv\Scripts\python -m uvicorn backend.app:app --reload --port 8000
```

Endpoints:
- `GET /api/portfolio`
- `POST /api/chat` body: `{ "message": "..." }`

