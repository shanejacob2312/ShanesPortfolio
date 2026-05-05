import json
import faiss
import numpy as np
import requests
from sentence_transformers import SentenceTransformer
import os
import pickle
import time
import hashlib
from typing import Any, Dict, List, Optional, Tuple

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

DEFAULT_DATA_PATH = os.environ.get("PORTFOLIO_DATA_PATH", "data/portfolio_data.json")
DEFAULT_LLM_URL = os.environ.get("PORTFOLIO_LLM_URL", "http://localhost:1234/v1/chat/completions")
DEFAULT_LLM_MODEL = os.environ.get("PORTFOLIO_LLM_MODEL", "phi-3.1-mini-4k-instruct")
# Hosted APIs (OpenAI, Groq, OpenRouter, …) need Bearer auth; LM Studio local often has no key.
DEFAULT_LLM_API_KEY = (os.environ.get("PORTFOLIO_LLM_API_KEY") or "").strip()
DEFAULT_EMBEDDING_MODEL = os.environ.get("PORTFOLIO_EMBED_MODEL", "all-MiniLM-L6-v2")

# Keep connect timeout short so missing local servers fail fast.
LLM_TIMEOUT_S = (3.0, 60.0)  # (connect, read)

# Retrieval / generation tuning (raise limits vs older defaults so answers aren’t clipped).
CONTEXT_CHAR_LIMIT = int(os.environ.get("PORTFOLIO_RAG_CONTEXT_CHARS", "3200"))
MIN_TOP_SCORE = float(os.environ.get("PORTFOLIO_RAG_MIN_SCORE", "0.15"))
LLM_MAX_TOKENS = int(os.environ.get("PORTFOLIO_LLM_MAX_TOKENS", "384"))
TYPE_BOOST_BIAS = float(os.environ.get("PORTFOLIO_RAG_TYPE_BOOST", "0.02"))

UNKNOWN_REPLY = (
    "I don’t have that in Shane’s portfolio notes yet. "
    "Try skills, internships, projects (PixelLedger, CareerSphere), or education."
)


class PortfolioRAG:
    def __init__(
        self,
        data_path: str = DEFAULT_DATA_PATH,
        llm_url: str = DEFAULT_LLM_URL,
        llm_model: str = DEFAULT_LLM_MODEL,
        embedding_model: str = DEFAULT_EMBEDDING_MODEL,
        llm_api_key: str | None = None,
        *,
        warmup_llm: bool = False,
    ):
        log("INIT START")

        log("Loading embedding model...")
        start = time.time()
        self.model = SentenceTransformer(embedding_model)
        log(f"Embedding model loaded in {time.time() - start:.2f}s")
        self.llm_url = llm_url
        self.llm_model = llm_model
        self.embedding_model = embedding_model
        self.llm_api_key = (llm_api_key if llm_api_key is not None else DEFAULT_LLM_API_KEY).strip()

        log("Loading data...")
        self.data = self.load_data(data_path)
        self.texts = [item["text"] for item in self.data]
        log(f"Loaded {len(self.texts)} documents")

        self.by_type: Dict[str, List[int]] = {}
        for idx, item in enumerate(self.data):
            t = (item.get("metadata") or {}).get("type") or "other"
            self.by_type.setdefault(str(t), []).append(idx)

        log("Loading or creating embeddings...")
        start = time.time()
        self.embeddings = self.load_or_create_embeddings()
        log(f"Embeddings ready in {time.time() - start:.2f}s")

        log("Normalizing embeddings...")
        self.embeddings = self.normalize(self.embeddings)

        log("Building FAISS index...")
        start = time.time()
        self.index = self.build_index(self.embeddings)
        log(f"FAISS built in {time.time() - start:.2f}s")

        if warmup_llm:
            log("Warming up LLM...")
            self.warmup_llm()

        log("INIT DONE\n")

    def _llm_headers(self) -> Dict[str, str]:
        h = {"Content-Type": "application/json"}
        if self.llm_api_key:
            h["Authorization"] = f"Bearer {self.llm_api_key}"
        return h

    def load_data(self, path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)

    def _embeddings_cache_key(self) -> str:
        h = hashlib.sha256()
        h.update(self.embedding_model.encode("utf-8"))
        for t in self.texts:
            h.update(b"\n")
            h.update(str(t).encode("utf-8"))
        return h.hexdigest()[:16]

    def load_or_create_embeddings(self):
        key = self._embeddings_cache_key()
        cache_file = f"embeddings.{key}.pkl"
        if os.path.exists(cache_file):
            log(f"Using cached embeddings ({cache_file})...")
            with open(cache_file, "rb") as f:
                return pickle.load(f)

        log("Computing embeddings...")
        start = time.time()
        emb = self.model.encode(
            self.texts,
            batch_size=8,
            show_progress_bar=True,
            normalize_embeddings=False,
        )
        log(f"Embedding computation took {time.time() - start:.2f}s")

        with open(cache_file, "wb") as f:
            pickle.dump(emb, f)
        return emb

    def normalize(self, vectors):
        vectors = np.asarray(vectors, dtype=np.float32)
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        norms = np.maximum(norms, 1e-12)
        return vectors / norms

    def build_index(self, embeddings):
        dimension = embeddings.shape[1]
        # With normalized vectors, inner-product == cosine similarity.
        index = faiss.IndexFlatIP(dimension)
        index.add(embeddings)
        return index

    def _guess_types(self, query: str) -> List[str]:
        q = query.lower()
        types: List[str] = []
        if any(w in q for w in ["skill", "stack", "technology", "technologies", "tools", "tech "]):
            types.append("skills")
        if any(
            w in q
            for w in [
                "experience",
                "intern",
                "internship",
                "worked at",
                "work experience",
                "technest",
                "perseverance",
            ]
        ):
            types.append("experience")
        if any(w in q for w in ["project", "pixelledger", "careersphere", "resume"]):
            types.append("projects")
        if any(
            w in q
            for w in [
                "about",
                "who are you",
                "who is shane",
                "background",
                "education",
                "college",
                "degree",
                "university",
                "saintgits",
            ]
        ):
            types.append("about")
        if any(w in q for w in ["contact", "email", "github", "linkedin", "reach", "mail"]):
            types.append("contact")
        if any(
            w in q
            for w in [
                "degree",
                "b.tech",
                "btech",
                "bachelor",
                "cse",
                "computer science",
            ]
        ):
            types.append("education")
        return types

    def search(self, query, k=4):
        log("Step 1: Encoding query...")
        start = time.time()
        query_vec = self.model.encode([query])
        query_vec = self.normalize(query_vec).astype(np.float32)
        log(f"Query encoded in {time.time() - start:.2f}s")

        log("Step 2: Searching FAISS...")
        start = time.time()
        probe_k = max(k * 3, 12)
        scores, indices = self.index.search(query_vec, probe_k)
        log(f"FAISS search took {time.time() - start:.4f}s")

        results_by_key: Dict[Any, dict] = {}
        for i, score in zip(indices[0], scores[0]):
            if i < 0:
                continue
            item = self.data[i].copy()
            sc = float(score)
            key = item.get("id") or i
            prev = results_by_key.get(key)
            if prev is None or sc > float(prev.get("score", 0.0)):
                item["score"] = sc
                results_by_key[key] = item

        # Type-aware retrieval: score boosted docs by cosine similarity (fixes score=0 bug).
        qrow = query_vec[0]
        emb = np.asarray(self.embeddings, dtype=np.float32)
        for t in self._guess_types(query):
            for idx in self.by_type.get(t, []):
                item = self.data[int(idx)].copy()
                sim = float(np.dot(qrow, emb[int(idx)]))
                boosted = sim + TYPE_BOOST_BIAS
                key = item.get("id") or int(idx)
                prev = results_by_key.get(key)
                if prev is None or boosted > float(prev.get("score", 0.0)):
                    item["score"] = boosted
                    results_by_key[key] = item

        merged = sorted(
            results_by_key.values(),
            key=lambda r: float(r.get("score", 0.0)),
            reverse=True,
        )
        return merged[: max(k, 4)]

    SYSTEM_PROMPT = """You are Shane Sebastian's portfolio assistant on his personal website.

Behavior:
- Answer ONLY using the CONTEXT and RECENT CHAT HISTORY supplied by the user message.
- If the answer is not supported by that material, reply exactly with: I don't know
- Be concise but helpful (about 2–6 short sentences when the context allows).
- Prefer plain sentences; no bullet lists unless the user asks for a list.
- Do not invent employers, projects, links, or credentials."""

    def build_chat_messages(
        self,
        context: str,
        question: str,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> List[Dict[str, str]]:
        log("Step 3: Building chat messages...")
        history_text = ""
        if history:
            cleaned = []
            for m in history[-8:]:
                role = m.get("role")
                content = (m.get("content") or "").strip()
                if role in ("user", "assistant") and content:
                    cleaned.append(f"{role.upper()}: {content}")
            if cleaned:
                history_text = "\n\nRECENT CHAT HISTORY:\n" + "\n".join(cleaned)

        user_body = (
            f"CONTEXT (portfolio notes):\n{context}"
            f"{history_text}\n\nQUESTION:\n{question.strip()}\n\n"
            "Answer in a natural tone for a visitor to the site."
        )
        return [
            {"role": "system", "content": self.SYSTEM_PROMPT},
            {"role": "user", "content": user_body},
        ]

    def call_llm(self, messages: List[Dict[str, str]]):
        log("Step 4: Sending request to LLM...")
        payload_chars = sum(len(m.get("content") or "") for m in messages)
        log(f"Message payload size: {payload_chars} chars")

        try:
            start = time.time()

            response = requests.post(
                self.llm_url,
                headers=self._llm_headers(),
                json={
                    "model": self.llm_model,
                    "messages": messages,
                    "temperature": 0.2,
                    "max_tokens": LLM_MAX_TOKENS,
                },
                timeout=LLM_TIMEOUT_S
            )

            log(f"LLM response received in {time.time() - start:.2f}s")
            log(f"STATUS: {response.status_code}")

            if response.status_code != 200:
                log(f"RAW ERROR: {response.text}")
                try:
                    err = response.json().get("error", {})
                    msg = err.get("message") or response.text
                except Exception:
                    msg = response.text
                msg = (msg or "").strip()
                return f"LLM error ({response.status_code}): {msg}" if msg else f"LLM error ({response.status_code})."

            data = response.json()
            content = (data["choices"][0]["message"]["content"] or "").strip()
            return content

        except requests.exceptions.Timeout:
            log("LLM request TIMED OUT")
            return "Timeout error."

        except requests.exceptions.ConnectionError as e:
            log(f"LLM connection failed: {e}")
            return (
                "LLM connection error. Make sure your local server is running at "
                f"{self.llm_url} (or set PORTFOLIO_LLM_URL)."
            )

        except Exception as e:
            log(f"LLM EXCEPTION: {str(e)}")
            return f"Error: {str(e)}"

    def warmup_llm(self):
        try:
            start = time.time()
            requests.post(
                self.llm_url,
                headers=self._llm_headers(),
                json={
                    "model": self.llm_model,
                    "messages": [{"role": "user", "content": "Hi"}],
                    "max_tokens": 5
                },
                timeout=(2.0, 8.0)
            )
            log(f"LLM warmed up in {time.time() - start:.2f}s")
        except Exception as e:
            log(f"LLM warmup failed (non-fatal): {e}")

    def _context_from_results(self, results: List[dict]) -> str:
        lines = []
        for r in results:
            tid = r.get("id")
            prefix = f"[{tid}] " if tid else ""
            lines.append(f"{prefix}{r.get('text', '').strip()}")
        blob = "\n".join(lines).strip()
        return blob[:CONTEXT_CHAR_LIMIT]

    def _postprocess_answer(self, raw: str) -> str:
        if not raw:
            return UNKNOWN_REPLY
        stripped = raw.strip()
        if stripped.startswith("LLM error") or stripped.startswith("Timeout error") or stripped.startswith(
            "LLM connection error"
        ):
            return stripped
        lowered = stripped.lower()
        if lowered in ("i don't know", "i don’t know", "unknown"):
            return UNKNOWN_REPLY
        if lowered.startswith("i don't know") or lowered.startswith("i don’t know"):
            return UNKNOWN_REPLY
        return stripped

    def generate_answer(self, question):
        log("\n--- NEW QUERY ---")

        results = self.search(question, k=4)

        log("Step 3.5: Building context...")
        if not results:
            return UNKNOWN_REPLY

        context = self._context_from_results(results)

        top_score = float(results[0].get("score", 0.0)) if results else 0.0
        if top_score < MIN_TOP_SCORE:
            return UNKNOWN_REPLY

        messages = self.build_chat_messages(context, question)
        answer = self._postprocess_answer(self.call_llm(messages))

        log("Final Answer Generated\n")
        return answer

    def answer_with_sources(
        self,
        question: str,
        *,
        k: int = 4,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Tuple[str, List[Dict[str, Any]]]:
        results = self.search(question, k=k)
        if not results:
            return UNKNOWN_REPLY, []

        context = self._context_from_results(results)
        top_score = float(results[0].get("score", 0.0)) if results else 0.0
        if top_score < MIN_TOP_SCORE:
            answer = UNKNOWN_REPLY
        else:
            messages = self.build_chat_messages(context, question, history=history)
            answer = self._postprocess_answer(self.call_llm(messages))
        sources = [
            {"id": r.get("id"), "text": r.get("text"), "score": float(r.get("score", 0.0))}
            for r in results
        ]
        return answer, sources


if __name__ == "__main__":
    print("SCRIPT STARTED", flush=True)
    rag = PortfolioRAG(warmup_llm=False)
    import sys

    # Non-interactive usage:
    #   python chatbot.py "What is PixelLedger?"
    if len(sys.argv) > 1:
        question = " ".join(sys.argv[1:]).strip()
        if question:
            print(rag.generate_answer(question))
            raise SystemExit(0)

    log("READY. Type a question and press Enter (Ctrl+C to exit).")
    try:
        while True:
            try:
                q = input("> ").strip()
            except EOFError:
                # Some terminals/environments don't provide interactive stdin.
                log("No interactive input available. Tip: run `python chatbot.py \"your question\"`.")
                break
            if not q:
                continue
            print(rag.generate_answer(q))
    except KeyboardInterrupt:
        log("Bye.")