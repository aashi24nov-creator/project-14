"""Pure-Python TF-IDF + metadata RAG retrieval engine."""

import math
import re
from collections import Counter
from typing import Any, Dict, List, Optional

from data import KNOWLEDGE_BASE

STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "had", "into", "can", "will", "per", "over", "when", "under",
    "about", "your", "their", "than", "more", "best", "what", "how", "why",
}


def tokenize(text: str) -> List[str]:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower())
    return [tok for tok in cleaned.split() if len(tok) > 2 and tok not in STOP_WORDS]


def retrieve_documents(
    query: str,
    crop: Optional[str] = None,
    state: Optional[str] = None,
    top_k: int = 4,
) -> List[Dict[str, Any]]:
    """Return top_k matching agricultural knowledge documents with relevance scores."""
    query_tokens = list(dict.fromkeys(tokenize(query)))
    doc_count = len(KNOWLEDGE_BASE)

    df: Counter[str] = Counter()
    for doc in KNOWLEDGE_BASE:
        combined = f"{doc['title']} {doc['summary']} {doc['content']} {doc['category']}"
        for tok in set(tokenize(combined)):
            df[tok] += 1

    scored = []
    for doc in KNOWLEDGE_BASE:
        corpus = (
            f"{doc['title']} {doc['summary']} {doc['content']} "
            f"{doc['category']} {' '.join(doc['crops'])} {' '.join(doc['states'])}"
        )
        tf = Counter(tokenize(corpus))
        title_tokens = set(tokenize(f"{doc['title']} {doc['category']}"))

        raw_score = 0.0
        matched_terms: List[str] = []
        for qt in query_tokens:
            freq = tf.get(qt, 0)
            if freq > 0:
                idf = math.log(1 + doc_count / max(1, df.get(qt, 1)))
                boost = 1.8 if qt in title_tokens else 1.0
                raw_score += min(freq, 4) * idf * boost
                matched_terms.append(qt)

        if crop and crop in doc["crops"]:
            raw_score += 1.6
        if state and state in doc["states"]:
            raw_score += 0.8
        if doc["id"] == "doc_crm_policy":
            raw_score += 0.4

        scored.append((raw_score, doc, matched_terms[:6]))

    max_score = max((s[0] for s in scored), default=1.0) or 1.0
    scored.sort(key=lambda item: item[0], reverse=True)

    return [
        {
            "doc_id": doc["id"],
            "title": doc["title"],
            "category": doc["category"],
            "source": doc["source"],
            "score": round(raw_score / max_score, 2),
            "matched_terms": terms,
            "excerpt": doc["summary"],
        }
        for raw_score, doc, terms in scored[:top_k]
    ]
