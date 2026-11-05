from pathlib import Path
try:
    import chromadb
except Exception:  # optional: app runs without vector search (missing or broken install)
    chromadb = None


PROJECT_ROOT = Path(__file__).resolve().parent.parent
CHROMA_PATH = PROJECT_ROOT / "data" / "chroma_db"

CHROMA_PATH.mkdir(parents=True, exist_ok=True)


class LocalCollection:
    """
    Pure-Python vector store with the same API subset as a ChromaDB collection
    (upsert / count / query / delete). Used automatically when ChromaDB is not installed.
    Embeddings: TF-IDF (word + character n-grams) with cosine similarity; persisted to JSON.
    """

    def __init__(self, name):
        import json
        self._json = json
        self.path = CHROMA_PATH / f"{name}_local.json"
        self.items = {}
        if self.path.exists():
            try:
                self.items = json.loads(self.path.read_text(encoding="utf-8"))
            except Exception:
                self.items = {}

    def _save(self):
        self.path.write_text(self._json.dumps(self.items), encoding="utf-8")

    @staticmethod
    def _tokens(text):
        import re
        words = re.findall(r"[a-z0-9]+", text.lower())
        grams = [w[i:i + 4] for w in words if len(w) > 4 for i in range(len(w) - 3)]
        return words + grams

    def _vectors(self, texts):
        import math
        from collections import Counter
        docs = [Counter(self._tokens(t)) for t in texts]
        all_docs = [Counter(self._tokens(v["document"])) for v in self.items.values()] or docs
        n = len(all_docs)
        df = Counter(tok for d in all_docs for tok in d)
        out = []
        for d in docs:
            v = {t: (1 + math.log(c)) * math.log((n + 1) / (df.get(t, 0) + 1) + 1) for t, c in d.items()}
            norm = math.sqrt(sum(x * x for x in v.values())) or 1.0
            out.append({t: x / norm for t, x in v.items()})
        return out

    def upsert(self, ids, documents, metadatas):
        for i, d, m in zip(ids, documents, metadatas):
            self.items[i] = {"document": d, "metadata": m}
        self._save()

    def count(self):
        return len(self.items)

    def _match(self, meta, where):
        return all(meta.get(k) == v for k, v in (where or {}).items())

    def query(self, query_texts, n_results=3, where=None, include=None):
        cands = [(k, v) for k, v in self.items.items() if self._match(v["metadata"], where)]
        qv = self._vectors(query_texts)[0]
        dvs = self._vectors([v["document"] for _, v in cands]) if cands else []
        scored = sorted(((sum(qv.get(t, 0) * x for t, x in dv.items()), k, v) for dv, (k, v) in zip(dvs, cands)), key=lambda z: -z[0])
        scored = [x for x in scored if x[0] > 0.02][:n_results]
        return {"ids": [[k for _, k, _ in scored]], "documents": [[v["document"] for _, _, v in scored]],
                "metadatas": [[v["metadata"] for _, _, v in scored]], "distances": [[round(1 - s, 4) for s, _, _ in scored]]}

    def delete(self, where=None, ids=None):
        for k in list(self.items):
            if (ids and k in ids) or (where and self._match(self.items[k]["metadata"], where)):
                del self.items[k]
        self._save()


VECTOR_BACKEND = "chromadb" if chromadb is not None else "local"


def get_chroma_client():
    """Return a persistent ChromaDB client."""
    if chromadb is None:
        raise RuntimeError("ChromaDB is not installed.")
    return chromadb.PersistentClient(path=str(CHROMA_PATH))


def get_or_create_collection(collection_name="financial_documents"):
    """Get an existing ChromaDB collection, or the built-in local vector store if ChromaDB is unavailable."""
    global VECTOR_BACKEND
    if chromadb is not None:
        try:
            client = get_chroma_client()
            return client.get_or_create_collection(
                name=collection_name,
                metadata={"description": "FinWell AI financial document chunks"},
            )
        except Exception as error:
            print(f"ChromaDB unavailable ({error}); using local vector store.")
    VECTOR_BACKEND = "local"
    return LocalCollection(collection_name)


def add_document_chunks(
    document_id,
    user_id,
    chunks,
    collection_name="financial_documents",
):
    """Store document text chunks in ChromaDB."""

    if not chunks:
        return {
            "success": False,
            "message": "No chunks were provided.",
            "stored_count": 0,
        }

    collection = get_or_create_collection(collection_name)

    ids = [
        f"user_{user_id}_doc_{document_id}_chunk_{index}"
        for index in range(len(chunks))
    ]

    metadatas = [
        {
            "document_id": int(document_id),
            "user_id": int(user_id),
            "chunk_index": index,
        }
        for index in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        documents=chunks,
        metadatas=metadatas,
    )

    return {
        "success": True,
        "message": "Document chunks stored successfully.",
        "stored_count": len(chunks),
    }


def search_document_chunks(
    query,
    user_id,
    n_results=3,
    collection_name="financial_documents",
):
    """Search for relevant chunks belonging to a specific user."""

    if not query or not query.strip():
        return {
            "success": False,
            "message": "Search query cannot be empty.",
            "results": [],
        }

    collection = get_or_create_collection(collection_name)

    if collection.count() == 0:
        return {
            "success": True,
            "message": "The collection is empty.",
            "results": [],
        }

    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count()),
        where={"user_id": int(user_id)},
        include=["documents", "metadatas", "distances"],
    )

    matches = []

    for index in range(len(results["ids"][0])):
        matches.append({
            "chunk_id": results["ids"][0][index],
            "text": results["documents"][0][index],
            "metadata": results["metadatas"][0][index],
            "distance": results["distances"][0][index],
        })

    return {
        "success": True,
        "message": "Search completed successfully.",
        "results": matches,
    }