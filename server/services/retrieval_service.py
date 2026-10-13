"""Retrieval layer for ProfilerAI v2.

Loads the interview Q/A corpus once, indexes with BM25, exposes
`retrieve_references(query, k)`. BM25 only — S5 showed it beats dense on
lexical interview queries.
"""
from __future__ import annotations

import functools
from datasets import load_dataset
from profilerai_x.retrieval.bm25 import BM25


@functools.lru_cache(maxsize=1)
def _load_corpus_and_index() -> tuple[BM25, list[str]]:
    ds = load_dataset("Shlok307/Interview_questions", split="train")
    docs: list[str] = [f"Q: {r['question']}\nA: {r['answer']}" for r in ds]
    bm = BM25().fit(docs)
    return bm, docs


def retrieve_references(query: str, k: int = 3) -> list[dict]:
    """Return top-k distinct Q/A references for the query.

    Over-fetches 5*k candidates, then dedupes by question text, since the
    underlying dataset contains near-duplicate rows.
    """
    bm, docs = _load_corpus_and_index()
    hits = bm.search(query, top_k=k * 5)

    out: list[dict] = []
    seen_q: set[str] = set()
    for doc_id, score in hits:
        text = docs[doc_id]
        q_part, a_part = text.split("\nA: ", 1)
        q_text = q_part.replace("Q: ", "", 1).strip()
        key = q_text.lower()
        if key in seen_q:
            continue
        seen_q.add(key)
        out.append({
            "question": q_text,
            "answer": a_part,
            "score": float(score),
        })
        if len(out) >= k:
            break
    return out