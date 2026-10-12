from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ── App ──────────────────────────────────────────────────────────────────
    app_name: str = "Travel AI Service"
    environment: str = "development"
    api_prefix: str = "/api"
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5000"]

    # ── Database ─────────────────────────────────────────────────────────────
    database_url: str = ""

    # ── RAG / ChromaDB ───────────────────────────────────────────────────────
    chroma_path: str = "./data/chroma"
    chroma_collection: str = "places"
    embedding_model: str = "models/text-embedding-004"
    rag_top_k: int = 15

    # ── LLM Provider ─────────────────────────────────────────────────────────
    # Accepted values: "gemini" | "openrouter"
    llm_provider: str = "openrouter"

    # ── Google Gemini ─────────────────────────────────────────────────────────
    google_api_key: str = ""
    model_name: str = "gemini-2.0-flash"

    # ── OpenRouter ────────────────────────────────────────────────────────────
    openrouter_api_key: str = ""
    openrouter_model: str = "deepseek/deepseek-flash-latest"
    openrouter_api_base: str = "https://openrouter.ai/api/v1"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="",
        extra="ignore",
    )


settings = Settings()
