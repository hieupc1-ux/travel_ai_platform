from crewai import Agent, LLM


def create_budget_agent() -> Agent:
    gemini_llm = LLM(
        model="gemini/gemini-3.6-flash",
        temperature=0.7,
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
            "preserve a balanced itinerary instead of making arbitrary changes. Keep "
            "at least MORNING, LUNCH, and EVENING activities for every day."
        ),
        llm=gemini_llm,
        verbose=True,
        allow_delegation=False,
    )
