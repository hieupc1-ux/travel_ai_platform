"""
app/core/llm.py
───────────────
LLM Factory — điểm duy nhất chịu trách nhiệm lựa chọn LLM provider.

Cách dùng:
    from app.core.llm import create_llm
    llm = create_llm()

Cấu hình qua .env:
    LLM_PROVIDER=gemini      → dùng Google Gemini
    LLM_PROVIDER=openrouter  → dùng OpenRouter
"""

import logging

from crewai import LLM

from app.core.config import settings

logger = logging.getLogger(__name__)

SUPPORTED_PROVIDERS = ("gemini", "openrouter")


def create_llm() -> LLM:
    """
    Đọc LLM_PROVIDER từ settings và trả về LLM tương ứng.

    Raises:
        ValueError: Nếu LLM_PROVIDER không được hỗ trợ.
        ValueError: Nếu API key tương ứng bị thiếu.
    """
    provider = settings.llm_provider.lower().strip()

    if provider not in SUPPORTED_PROVIDERS:
        raise ValueError(
            f"Unsupported LLM provider: {provider}\n"
            f"Supported providers: {', '.join(SUPPORTED_PROVIDERS)}"
        )

    if provider == "gemini":
        return _create_gemini_llm()

    # provider == "openrouter"
    return _create_openrouter_llm()


# ─── Private helpers ──────────────────────────────────────────────────────────

def _create_gemini_llm() -> LLM:
    """Khởi tạo Gemini LLM qua crewai.LLM (LiteLLM backend)."""
    if not settings.google_api_key:
        raise ValueError(
            "LLM_PROVIDER=gemini but GOOGLE_API_KEY is not set in .env"
        )

    logger.info("[AI] LLM Provider: Gemini")
    logger.info("[AI] Model: %s", settings.model_name)

    return LLM(
        model=f"gemini/{settings.model_name}",
        temperature=0.7,
        api_key=settings.google_api_key,
    )


def _create_openrouter_llm() -> LLM:
    """Khởi tạo OpenRouter LLM qua crewai.LLM (LiteLLM backend)."""
    if not settings.openrouter_api_key:
        raise ValueError(
            "LLM_PROVIDER=openrouter but OPENROUTER_API_KEY is not set in .env"
        )

    logger.info("[AI] LLM Provider: OpenRouter")
    logger.info("[AI] Model: %s", settings.openrouter_model)

    return LLM(
        model=f"openrouter/{settings.openrouter_model}",
        temperature=0.7,
        api_key=settings.openrouter_api_key,
        api_base=settings.openrouter_api_base,
    )
