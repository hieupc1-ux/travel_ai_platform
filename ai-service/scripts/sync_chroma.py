from __future__ import annotations

import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

SERVICE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE_ROOT))
load_dotenv(SERVICE_ROOT / ".env")

from app.core.config import settings  # noqa: E402
from app.rag.chroma_store import upsert_places  # noqa: E402


def main() -> None:
    if not settings.database_url:
        raise RuntimeError("DATABASE_URL is missing from ai-service/.env")

    query = """
        SELECT id::text, name, category::text, description, price_range,
               city, tags
        FROM "Place"
        ORDER BY name
    """
    database_url = urlsplit(settings.database_url)
    connection_url = urlunsplit(
        (
            database_url.scheme,
            database_url.netloc,
            database_url.path,
            urlencode(
                [
                    (key, value)
                    for key, value in parse_qsl(database_url.query)
                    if key != "schema"
                ]
            ),
            database_url.fragment,
        )
    )
    with psycopg.connect(connection_url, row_factory=dict_row) as connection:
        with connection.cursor() as cursor:
            cursor.execute(query)
            rows = cursor.fetchall()

    places = [
        {
            "id": row["id"],
            "name": row["name"],
            "category": row["category"],
            "description": row["description"],
            "priceRange": row["price_range"],
            "city": row["city"],
            "tags": row["tags"] or [],
        }
        for row in rows
    ]

    if not places:
        print(
            "No places found in PostgreSQL table \"Place\". "
            "The sync source is the database, not a JSON file."
        )
        print(
            "Run the backend Prisma seed first, then rerun this command."
        )
        return

    indexed = upsert_places(places)
    print(f"Indexed {indexed} places into '{settings.chroma_collection}'.")


if __name__ == "__main__":
    main()
