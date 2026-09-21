from crewai import Agent, LLM

from app.core.config import settings


def create_place_selector_agent() -> Agent:
    openrouter_llm = LLM(
        model=f"openrouter/{settings.openrouter_model}",
        temperature=0.7,
        api_key=settings.openrouter_api_key,
        api_base=settings.openrouter_api_base,
        # additional_params={"num_retries": 0},
    )
    return Agent(
        role="Local Travel Expert",
        goal=(
            "Analyze the destination, travel style, budget, and available places. "
            "Select the most suitable places while preserving category diversity. "
            "Include ATTRACTION, CAFE, and RESTAURANT when those categories are available."
        ),
        backstory=(
            "You are a knowledgeable local who knows hidden gems, excellent food, "
            "and places that match each traveler's preferences. You make practical "
            "selections based only on the places supplied by the user."
        ),
        llm=openrouter_llm,
        verbose=True,
        allow_delegation=False,
    )
