from __future__ import annotations

from pathlib import Path
from typing import Any

import chromadb
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction

from app.core.config import settings
from app.models.schedule import AvailablePlace


_LOCAL_EMBEDDING_FUNCTION = DefaultEmbeddingFunction()


def _collection():
    Path(settings.chroma_path).mkdir(parents=True, exist_ok=True)
    client = chromadb.PersistentClient(path=settings.chroma_path)
    return client.get_or_create_collection(
        name=settings.chroma_collection,
        metadata={"hnsw:space": "cosine"},
        embedding_function=_LOCAL_EMBEDDING_FUNCTION,
    )


def place_document(place: dict[str, Any]) -> str:
    tags = ", ".join(place.get("tags") or [])
    return "\n".join(
        [
            f"Name: {place.get('name', '')}",
            f"Category: {place.get('category', '')}",
            f"Description: {place.get('description') or ''}",
            f"Price range: {place.get('priceRange') or 0} VND",
            f"Tags: {tags}",
            f"City: {place.get('city') or ''}",
        ]
    )


def upsert_places(places: list[dict[str, Any]]) -> int:
    if not places:
        return 0

    collection = _collection()
    documents = [place_document(place) for place in places]
    collection.upsert(
        ids=[str(place["id"]) for place in places],
        documents=documents,
        metadatas=[
            {
                "id": str(place["id"]),
                "name": str(place.get("name", "")),
                "category": str(place.get("category", "")),
                "city": str(place.get("city") or ""),
                "priceRange": float(place.get("priceRange") or 0),
            }
            for place in places
        ],
    )
    return len(places)


def search_places(destination: str, style: str, budget: float, limit: int) -> list[AvailablePlace]:
    collection = _collection()
    query = (
        f"Travel places in {destination}. Preferred travel style: {style}. "
        f"Budget: {budget} VND. Find attractions, restaurants, and cafes."
    )
    result = collection.query(
        query_texts=[query],
        n_results=limit,
        where={"city": {"$eq": destination}},
        include=["metadatas"],
    )
    metadatas = (result.get("metadatas") or [[]])[0]
    ids = (result.get("ids") or [[]])[0]
    if not metadatas:
        # Chroma metadata filters are case-sensitive; retry for destinations
        # whose casing or diacritics differ from the database value.
        result = collection.query(
            query_texts=[query],
            n_results=min(max(limit * 3, limit), 50),
            include=["metadatas"],
        )
        metadatas = (result.get("metadatas") or [[]])[0]
        ids = (result.get("ids") or [[]])[0]
        destination_key = destination.casefold()
        filtered = [
            (place_id, metadata)
            for place_id, metadata in zip(ids, metadatas)
            if str(metadata.get("city", "")).casefold() == destination_key
        ]
        ids = [place_id for place_id, _ in filtered][:limit]
        metadatas = [metadata for _, metadata in filtered][:limit]

    return [
        AvailablePlace(
            id=str(metadata["id"]) if "id" in metadata else str(ids[index]),
            name=str(metadata.get("name", "")),
            category=str(metadata.get("category", "ATTRACTION")),
            priceRange=float(metadata.get("priceRange", 0)),
        )
        for index, metadata in enumerate(metadatas)
    ]
