from crewai import Agent

from app.core.llm import create_llm


def create_place_selector_agent() -> Agent:
    llm = create_llm()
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
        llm=llm,
        verbose=True,
        allow_delegation=False,
    )
