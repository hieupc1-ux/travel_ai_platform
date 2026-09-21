from crewai import Agent, Task


def create_place_selection_task(agent: Agent) -> Task:
    return Task(
        description=(
            "From the request inputs, select the best available places for the traveler.\n"
            "Destination: {destination}\n"
            "Style: {style}\n"
            "Budget: {budget}\n"
            "Available places: {available_places}\n\n"
            "Return only valid JSON in this shape, with no markdown:\n"
            '{"selected_place_ids":["id-1","id-2"]}\n'
            "Use only IDs from available_places. Prefer enough places for the requested "
            "number of days, and include ATTRACTION, CAFE, and RESTAURANT when available."
        ),
        expected_output=(
            "A JSON object containing selected_place_ids, an array of available place IDs "
            "ordered by suitability."
        ),
        agent=agent,
        max_retries=0,
    )
