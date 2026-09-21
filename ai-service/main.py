import logging
import re
import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(Path(__file__).with_name(".env"))

from app.core.config import settings
from app.core.crew import create_itinerary_crew
from app.models.schedule import ScheduleRequest, ScheduleResponse
from app.rag.chroma_store import search_places
from app.services.budget_validator import (
    ItineraryValidationError,
    validate_and_optimize,
)

logger = logging.getLogger(__name__)
MAX_CREW_RETRIES = 3
RETRY_BASE_DELAY_SECONDS = 2
LLM_QUOTA_MESSAGE = (
    "AI service is temporarily unavailable because the OpenRouter API quota has been "
    "exceeded. Please try again later."
)

app = FastAPI(
    title="Travel AI Planner",
    version="1.0.0",
    description="AI service for generating personalized travel itineraries",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "service": settings.app_name}


@app.post("/api/ai/generate", response_model=ScheduleResponse)
def generate_schedule(request: ScheduleRequest) -> ScheduleResponse:
    """Retrieve grounded places from ChromaDB, then run the CrewAI workflow."""
    if not settings.openrouter_api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is missing from ai-service/.env",
        )

    try:
        available_places = search_places(
            destination=request.destination,
            style=request.style,
            budget=request.budget,
            limit=settings.rag_top_k,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to query ChromaDB: {exc}",
        ) from exc

    if not available_places:
        raise HTTPException(
            status_code=404,
            detail=f"No indexed places found for {request.destination}. Run sync_chroma.py first.",
        )

    crew = create_itinerary_crew()
    inputs = {
        "destination": request.destination,
        "days": request.days,
        "budget": request.budget,
        "style": request.style,
        "available_places": [place.model_dump() for place in available_places],
    }
    result = None
    for attempt in range(1, MAX_CREW_RETRIES + 1):
        try:
            logger.info("[AI] OpenRouter request started")
            logger.info("[AI] Crew attempt %d/%d", attempt, MAX_CREW_RETRIES)
            result = crew.kickoff(inputs=inputs)
            break
        except Exception as exc:
            if _is_llm_quota_exceeded(exc):
                retry_delay = _extract_retry_delay(exc)
                if retry_delay is not None:
                    logger.error(
                        "[AI] OpenRouter 429 - quota exceeded, stopping retry "
                        "(provider retryDelay=%ss)",
                        retry_delay,
                    )
                else:
                    logger.error("[AI] OpenRouter 429 - quota exceeded, stopping retry")
                raise HTTPException(status_code=429, detail=LLM_QUOTA_MESSAGE) from exc

            if not _is_llm_temporarily_unavailable(exc):
                logger.error("[AI] Crew execution failed without retry: %s", type(exc).__name__)
                raise HTTPException(
                    status_code=503,
                    detail="AI service temporarily unavailable. Please try again later.",
                ) from exc

            if attempt == MAX_CREW_RETRIES:
                logger.error("[AI] Crew execution failed after %d attempts", attempt)
                raise HTTPException(
                    status_code=503,
                    detail="AI service temporarily unavailable. Please try again later.",
                ) from exc
            delay = RETRY_BASE_DELAY_SECONDS * (2 ** (attempt - 1))
            logger.warning("[AI] OpenRouter 503 - retrying")
            logger.warning(
                "[AI] Retry %d/%d in %ds after %s",
                attempt,
                MAX_CREW_RETRIES,
                delay,
                type(exc).__name__,
            )
            time.sleep(delay)

    try:
        if result is None:
            raise ValueError("CrewAI returned no result")
        if result.pydantic is not None:
            schedule = ScheduleResponse.model_validate(result.pydantic)
        elif result.json_dict is not None:
            schedule = ScheduleResponse.model_validate(result.json_dict)
        else:
            raise ValueError("CrewAI returned no structured schedule")

        logger.info("[AI] Crew execution completed")
        logger.info("[BUDGET] Final itinerary validation started")
        return validate_and_optimize(
            schedule=schedule,
            available_places=available_places,
            budget=request.budget,
            expected_days=request.days,
        )
    except ItineraryValidationError as exc:
        logger.error("[BUDGET] Validation failed: %s", exc)
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail="AI service returned an invalid itinerary.",
        ) from exc


def _is_llm_quota_exceeded(exc: Exception) -> bool:
    message = str(exc).lower()
    return (
        "429" in message
        or "resource_exhausted" in message
        or "quota exceeded" in message
    )


def _is_llm_temporarily_unavailable(exc: Exception) -> bool:
    message = str(exc).lower()
    return "503" in message or "service unavailable" in message or "high demand" in message


def _extract_retry_delay(exc: Exception) -> int | None:
    match = re.search(r"retrydelay[^0-9]*(\d+)", str(exc).lower())
    return int(match.group(1)) if match else None


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
