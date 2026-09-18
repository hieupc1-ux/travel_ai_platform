import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(Path(__file__).with_name(".env"))

from app.core.config import settings
from app.core.crew import create_itinerary_crew
from app.models.schedule import ScheduleRequest, ScheduleResponse
from app.rag.chroma_store import search_places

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
    if not os.getenv("GOOGLE_API_KEY"):
        raise HTTPException(
            status_code=500,
            detail="GOOGLE_API_KEY is missing from ai-service/.env",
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
    result = crew.kickoff(
        inputs={
            "destination": request.destination,
            "days": request.days,
            "budget": request.budget,
            "style": request.style,
            "available_places": [place.model_dump() for place in available_places],
        }
    )

    if result.pydantic is not None:
        return ScheduleResponse.model_validate(result.pydantic)
    if result.json_dict is not None:
        return ScheduleResponse.model_validate(result.json_dict)
    raise HTTPException(
        status_code=502,
        detail="CrewAI returned no valid ScheduleResponse output",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
