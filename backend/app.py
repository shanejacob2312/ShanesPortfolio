from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from chatbot import PortfolioRAG, DEFAULT_DATA_PATH


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = Path(os.environ.get("PORTFOLIO_DATA_PATH", DEFAULT_DATA_PATH))
if not DATA_PATH.is_absolute():
    DATA_PATH = ROOT / DATA_PATH


app = FastAPI(title="Portfolio API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


rag: PortfolioRAG | None = None
rag_data_mtime: float | None = None


class ChatRequest(BaseModel):
    message: str
    history: list[dict[str, str]] = Field(default_factory=list)


@app.on_event("startup")
def _startup() -> None:
    global rag, rag_data_mtime
    # Load once so the first chat message isn't painfully slow.
    rag = PortfolioRAG(data_path=str(DATA_PATH), warmup_llm=False)
    try:
        rag_data_mtime = DATA_PATH.stat().st_mtime
    except Exception:
        rag_data_mtime = None


def _ensure_rag_fresh() -> None:
    global rag, rag_data_mtime
    try:
        current = DATA_PATH.stat().st_mtime
    except Exception:
        current = None

    if rag is None:
        rag = PortfolioRAG(data_path=str(DATA_PATH), warmup_llm=False)
        rag_data_mtime = current
        return

    if current is not None and rag_data_mtime is not None and current <= rag_data_mtime:
        return

    # Data changed (or we couldn't read previous mtime) → rebuild retrieval.
    rag = PortfolioRAG(data_path=str(DATA_PATH), warmup_llm=False)
    rag_data_mtime = current


def _derive_portfolio(items: list[dict[str, Any]]) -> dict[str, Any]:
    by_type: dict[str, list[dict[str, Any]]] = {}
    for it in items:
        t = (it.get("metadata") or {}).get("type") or "other"
        by_type.setdefault(str(t), []).append(it)

    about = (by_type.get("about") or [{}])[0].get("text")
    skills_text = (by_type.get("skills") or [{}])[0].get("text") or ""
    experience = (by_type.get("experience") or [{}])[0].get("text")
    projects = [{"id": p.get("id"), "text": p.get("text")} for p in by_type.get("projects", [])]

    # Very small heuristic: pull a name if the about line starts with it.
    name = None
    if isinstance(about, str) and " is " in about:
        name = about.split(" is ", 1)[0].strip()

    skills: list[str] = []
    if isinstance(skills_text, str):
        # e.g. "Shane is skilled in Python, FastAPI, ..."
        s = skills_text
        if " in " in s:
            s = s.split(" in ", 1)[1]
        skills = [x.strip().strip(".") for x in s.split(",") if x.strip()]

    return {
        "name": name,
        "about": about,
        "skills": skills,
        "experience": experience,
        "projects": projects,
    }


@app.get("/api/portfolio")
def portfolio() -> dict[str, Any]:
    try:
        import json

        with open(DATA_PATH, "r", encoding="utf-8") as f:
            items = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load portfolio data: {e}")

    return {"items": items, "derived": _derive_portfolio(items)}


@app.post("/api/chat")
def chat(req: ChatRequest) -> dict[str, Any]:
    _ensure_rag_fresh()
    if rag is None:
        raise HTTPException(status_code=503, detail="Chatbot not ready yet.")

    msg = (req.message or "").strip()
    if not msg:
        raise HTTPException(status_code=400, detail="Message is required.")

    try:
        answer, sources = rag.answer_with_sources(msg, k=6, history=req.history or [])
        return {"answer": answer, "sources": sources}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {e}")

