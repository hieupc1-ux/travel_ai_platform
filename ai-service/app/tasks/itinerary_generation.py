from crewai import Agent, Task

from app.models.schedule import ScheduleResponse


def create_itinerary_generation_task(agent: Agent, selection_task: Task) -> Task:
    return Task(
        description=(
            "Create the final itinerary using the selected places from the previous task.\n"
            "Destination: {destination}\n"
            "Days: {days}\n"
            "Style: {style}\n"
            "Budget: {budget}\n"
            "Available places: {available_places}\n\n"
            "CRITICAL: Generate EXACTLY {days} day objects, numbered 1 to {days}. "
            "Never generate more or fewer days than {days}. "
            "dayNumber must be exactly 1..{days}.\n\n"
            "Schedule selected places across exactly {days} day objects. Use at most one "
            "activity per time slot in each day. MUST create at least 3 activities in "
            "EVERY day: exactly one MORNING, one LUNCH, and one EVENING activity. "
            "Do not leave any of these sessions empty. For long trips, do not return "
            "only a few days or a sparse schedule. Choose diverse places from the RAG "
            "data and reuse a place only when necessary. Use only MORNING, LUNCH, "
            "AFTERNOON, or EVENING for timeSlot. place_id must refer to an available "
            "place. Return only the JSON object; never add markdown, comments, or "
            "explanations."
        ),
        expected_output=(
            "A JSON object that exactly matches ScheduleResponse: "
            '{"days":[{"dayNumber":1,"activities":[{"place_id":"...","timeSlot":"MORNING","note":"..."}]}]}'
        ),
        agent=agent,
        context=[selection_task],
        output_pydantic=ScheduleResponse,
        max_retries=0,
    )
