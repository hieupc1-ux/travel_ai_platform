from crewai import Agent, Task

from app.models.schedule import ScheduleResponse


def create_budget_review_task(agent: Agent, itinerary_task: Task) -> Task:
    return Task(
        description=(
            "Review the itinerary produced by the planner.\n"
            "Trip duration: {days} days\n"
            "Total budget: {budget} VND\n"
            "Available places and prices: {available_places}\n\n"
            "CRITICAL RULES:\n"
            "- You are a budget validator, NOT an itinerary generator.\n"
            "- The original itinerary from the planner is authoritative.\n"
            "- Preserve EXACTLY {days} days. Never add or remove days.\n"
            "- dayNumber must be exactly 1..{days}. Never create dayNumber "
            "values outside this range.\n"
            "- If the original itinerary contains {days} days, the final output "
            "MUST contain exactly {days} days.\n"
            "- Never increase the number of days or activities solely to use "
            "more budget.\n"
            "- The budget is a maximum limit, not a spending target.\n"
            "- Reuse a place only when necessary.\n\n"
            "Calculate the estimated total using each place priceRange. If it exceeds "
            "the budget, replace activities with cheaper places from the supplied list "
            "or remove the least valuable optional activities while keeping the "
            "itinerary realistic. Keep at exactly one MORNING, one LUNCH, and one "
            "EVENING activity in every day. "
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
