from crewai import Agent, Task

from app.models.schedule import ScheduleResponse


def create_budget_review_task(agent: Agent, itinerary_task: Task) -> Task:
    return Task(
        description=(
            "Review the itinerary produced by the planner.\n"
            "Total budget: {budget} VND\n"
            "Available places and prices: {available_places}\n\n"
            "Calculate the estimated total using each place priceRange. If it exceeds "
            "the budget, replace activities with cheaper places from the supplied list "
            "or remove the least valuable activities while keeping the itinerary "
            "realistic. If the budget is not fully used, you MUST prefer premium "
            "restaurants, paid attractions, or upgraded experiences from the supplied "
            "places and make the total as close as possible to the budget without "
            "exceeding it. Do not make the schedule unnecessarily cheap. Keep at "
            "exactly one MORNING, one LUNCH, and one EVENING activity in every day. "
            "Do not create multiple activities with the same required timeSlot on "
            "the same day. The final estimated total MUST NOT exceed the user's "
            "total budget. "
            "Never invent a place_id. Preserve valid dayNumber and timeSlot values. "
            "Return only JSON matching ScheduleResponse, without markdown."
        ),
        expected_output=(
            "A budget-compliant JSON object matching "
            '{"days":[{"dayNumber":1,"activities":[{"place_id":"...","timeSlot":"MORNING","note":"..."}]}]}'
        ),
        agent=agent,
        context=[itinerary_task],
        output_pydantic=ScheduleResponse,
        max_retries=0,
    )
