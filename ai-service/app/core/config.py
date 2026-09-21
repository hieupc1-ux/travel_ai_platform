from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Travel AI Service"
    environment: str = "development"
    api_prefix: str = "/api"
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5000"]
    database_url: str = ""
    chroma_path: str = "./data/chroma"
    chroma_collection: str = "places"
    embedding_model: str = "models/text-embedding-004"
    rag_top_k: int = 15
    openrouter_api_key: str = ""
    openrouter_model: str = "deepseek/deepseek-flash-latest"
    openrouter_api_base: str = "https://openrouter.ai/api/v1"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="",
        extra="ignore",
    )


settings = Settings()
