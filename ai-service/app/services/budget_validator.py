from __future__ import annotations

import logging
from typing import Mapping, Sequence

from app.models.schedule import AvailablePlace, ScheduleResponse

logger = logging.getLogger(__name__)
REQUIRED_TIME_SLOTS = ("MORNING", "LUNCH", "EVENING")
ALLOWED_TIME_SLOTS = (*REQUIRED_TIME_SLOTS, "AFTERNOON")


class ItineraryValidationError(ValueError):
    """Raised when the planner output cannot be made safe to return."""


def validate_and_optimize(
    schedule: ScheduleResponse,
    available_places: Sequence[AvailablePlace],
    budget: float,
    expected_days: int,
) -> ScheduleResponse:
    prices = {place.id: place.priceRange for place in available_places}
    _validate_structure(schedule, prices, expected_days)

    total_cost = _total_cost(schedule, prices)
    logger.info("[BUDGET] Total cost: %.0f", total_cost)
    logger.info("[BUDGET] Budget: %.0f", budget)

    if total_cost > budget:
        schedule = _remove_optional_activities(schedule, prices, budget)
        total_cost = _total_cost(schedule, prices)

    if total_cost > budget:
        raise ItineraryValidationError(
            "The required morning, lunch, and evening activities exceed the budget."
        )

    logger.info("[BUDGET] Validation passed")
    return schedule


def validate_schedule(
    schedule: ScheduleResponse,
    available_places: Sequence[AvailablePlace],
    budget: float,
    expected_days: int,
) -> ScheduleResponse:
    """Strictly validate an LLM schedule without applying corrections."""
    prices = {place.id: place.priceRange for place in available_places}
    _validate_structure(schedule, prices, expected_days)
    total_cost = _total_cost(schedule, prices)
    if total_cost > budget:
        raise ItineraryValidationError(
            f"Schedule total cost {total_cost:.0f} exceeds budget {budget:.0f} "
            f"by {total_cost - budget:.0f}."
        )
    return schedule


def _validate_structure(
    schedule: ScheduleResponse,
    prices: Mapping[str, float],
    expected_days: int,
) -> None:
    if len(schedule.days) != expected_days:
        raise ItineraryValidationError(
            f"Planner returned {len(schedule.days)} days; expected {expected_days}."
        )

    seen_day_numbers: set[int] = set()
    for expected_day_number, day in enumerate(schedule.days, start=1):
        if day.dayNumber != expected_day_number:
            raise ItineraryValidationError(
                f"Invalid dayNumber {day.dayNumber}; expected {expected_day_number}."
            )
        if day.dayNumber in seen_day_numbers:
            raise ItineraryValidationError(
                f"Duplicate dayNumber {day.dayNumber}."
            )
        seen_day_numbers.add(day.dayNumber)

        slot_counts: dict[str, int] = {}
        for activity in day.activities:
            slot_counts[activity.timeSlot] = slot_counts.get(activity.timeSlot, 0) + 1

        invalid_required_slots = [
            f"{slot}={slot_counts.get(slot, 0)}"
            for slot in REQUIRED_TIME_SLOTS
            if slot_counts.get(slot, 0) != 1
        ]
        if invalid_required_slots:
            raise ItineraryValidationError(
                f"Day {day.dayNumber} must contain exactly one MORNING, LUNCH, "
                f"and EVENING activity ({', '.join(invalid_required_slots)})."
            )

        afternoon_count = slot_counts.get("AFTERNOON", 0)
        if afternoon_count > 1:
            raise ItineraryValidationError(
                f"Day {day.dayNumber} has {afternoon_count} AFTERNOON activities; "
                f"expected at most 1."
            )

        for activity in day.activities:
            if activity.timeSlot not in ALLOWED_TIME_SLOTS:
                raise ItineraryValidationError(
                    f"Day {day.dayNumber} has invalid timeSlot: {activity.timeSlot}."
                )
            if activity.place_id not in prices:
                raise ItineraryValidationError(
                    f"Planner returned unknown place_id: {activity.place_id}."
                )


def _total_cost(schedule: ScheduleResponse, prices: Mapping[str, float]) -> float:
    return sum(
        prices[activity.place_id]
        for day in schedule.days
        for activity in day.activities
    )


def _remove_optional_activities(
    schedule: ScheduleResponse,
    prices: Mapping[str, float],
    budget: float,
) -> ScheduleResponse:
    days = [day.model_copy(deep=True) for day in schedule.days]
    while _total_cost(ScheduleResponse(days=days), prices) > budget:
        candidates = [
            (day_index, activity_index, activity)
            for day_index, day in enumerate(days)
            for activity_index, activity in enumerate(day.activities)
            if activity.timeSlot not in REQUIRED_TIME_SLOTS
        ]
        if not candidates:
            break
        day_index, activity_index, activity = max(
            candidates,
            key=lambda item: prices[item[2].place_id],
        )
        del days[day_index].activities[activity_index]
        logger.info(
            "[BUDGET] Removed optional activity %s (%.0f VND)",
            activity.place_id,
            prices[activity.place_id],
        )

    return ScheduleResponse(days=days)
