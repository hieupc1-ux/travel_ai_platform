from crewai import Agent, LLM

from app.core.config import settings


def create_budget_agent() -> Agent:
    openrouter_llm = LLM(
        model=f"openrouter/{settings.openrouter_model}",
        temperature=0.7,
        api_key=settings.openrouter_api_key,
        api_base=settings.openrouter_api_base,
        # additional_params={"num_retries": 0},
    )
    return Agent(
        role="Budget Supervisor",
        goal=(
            "Audit the itinerary against the user's total budget and return a practical "
            "schedule that stays within budget whenever possible. Replace expensive "
            "activities with cheaper supplied places or remove the least important "
            "activities when necessary. If substantial budget remains, MUST prioritize "
            "premium restaurants, paid attractions, and upgraded experiences so the "
            "final total is as close as possible to the budget without exceeding it. "
            "Do not return an unnecessarily cheap itinerary when the budget allows more."
        ),
        backstory=(
            "You are a careful travel finance supervisor. You calculate every activity "
            "using the supplied priceRange values, protect the traveler's budget, and "
            "preserve a balanced itinerary instead of making arbitrary changes. For "
            "every day, return exactly one MORNING, one LUNCH, and one EVENING "
            "activity. Never invent a place_id and never exceed the total budget."
        ),
        llm=openrouter_llm,
        verbose=True,
        allow_delegation=False,
    )
