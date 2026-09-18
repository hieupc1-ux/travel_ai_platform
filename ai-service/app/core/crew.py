from crewai import Crew as CrewAI, Process

from app.agents.itinerary_planner import create_itinerary_planner_agent
from app.agents.budget_agent import create_budget_agent
from app.agents.place_selector import create_place_selector_agent
from app.tasks.budget_review import create_budget_review_task
from app.tasks.itinerary_generation import create_itinerary_generation_task
from app.tasks.place_selection import create_place_selection_task


def create_itinerary_crew() -> CrewAI:
    selector = create_place_selector_agent()
    planner = create_itinerary_planner_agent()
    budget_agent = create_budget_agent()

    selection_task = create_place_selection_task(selector)
    itinerary_task = create_itinerary_generation_task(planner, selection_task)
    budget_task = create_budget_review_task(budget_agent, itinerary_task)

    return CrewAI(
        agents=[selector, planner, budget_agent],
        tasks=[selection_task, itinerary_task, budget_task],
        process=Process.sequential,
        verbose=True,
        max_rpm=15,
    )
