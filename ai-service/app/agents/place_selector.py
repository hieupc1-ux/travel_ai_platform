from crewai import Agent, LLM


def create_place_selector_agent() -> Agent:
    gemini_llm = LLM(
        model="gemini/gemini-3.6-flash",
        temperature=0.7,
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
        llm=gemini_llm,
        verbose=True,
        allow_delegation=False,
    )
