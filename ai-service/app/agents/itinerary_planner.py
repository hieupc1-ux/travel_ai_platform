from crewai import Agent, LLM

from app.core.config import settings


def create_itinerary_planner_agent() -> Agent:
    openrouter_llm = LLM(
        model=f"openrouter/{settings.openrouter_model}",
        temperature=0.7,
        api_key=settings.openrouter_api_key,
        api_base=settings.openrouter_api_base,
        # additional_params={"num_retries": 0},
    )
    return Agent(
        role="Master Itinerary Planner",
        goal=(
            "Use the selected places from the previous task to create a balanced "
            "multi-day itinerary. Schedule activities into MORNING, LUNCH, "
            "AFTERNOON, and EVENING without overloading a time slot. "
            "MUST create at least 3 activities for every day: one MORNING, one "
            "LUNCH, and one EVENING activity. Never leave any of those sessions empty. "
            "Use diverse places from the RAG data."
        ),
        backstory=(
            "You are a meticulous itinerary planner. You understand realistic pacing: "
            "sightseeing is best during the day, meals belong in meal slots, and each "
            "day should be practical and enjoyable. You must fill every day with at "
            "least morning, lunch, and evening activities, even on long trips."
        ),
        llm=openrouter_llm,
        verbose=True,
        allow_delegation=False,
    )
