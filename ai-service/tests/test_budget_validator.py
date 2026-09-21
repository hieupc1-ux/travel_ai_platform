import unittest

from app.models.schedule import ActivityItem, AvailablePlace, DayPlan, ScheduleResponse
from app.services.budget_validator import (
    ItineraryValidationError,
    validate_and_optimize,
    validate_schedule,
)


PLACES = [
    AvailablePlace(id="morning", name="Morning", category="ATTRACTION", priceRange=250_000),
    AvailablePlace(id="lunch", name="Lunch", category="RESTAURANT", priceRange=250_000),
    AvailablePlace(id="evening", name="Evening", category="ATTRACTION", priceRange=250_000),
    AvailablePlace(id="optional", name="Optional", category="CAFE", priceRange=340_000),
]


def schedule(*activities: tuple[str, str]) -> ScheduleResponse:
    return ScheduleResponse(
        days=[
            DayPlan(
                dayNumber=1,
                activities=[
                    ActivityItem(place_id=place_id, timeSlot=slot, note="")
                    for place_id, slot in activities
                ],
            )
        ]
    )


class BudgetValidatorTests(unittest.TestCase):
    def test_over_budget_is_rejected_by_strict_validation(self) -> None:
        with self.assertRaises(ItineraryValidationError):
            validate_schedule(
                schedule(
                    ("morning", "MORNING"),
                    ("lunch", "LUNCH"),
                    ("evening", "EVENING"),
                    ("optional", "AFTERNOON"),
                ),
                PLACES,
                budget=1_000_000,
                expected_days=1,
            )

    def test_over_budget_optional_activity_is_removed_safely(self) -> None:
        result = validate_and_optimize(
            schedule(
                ("morning", "MORNING"),
                ("lunch", "LUNCH"),
                ("evening", "EVENING"),
                ("optional", "AFTERNOON"),
            ),
            PLACES,
            budget=1_000_000,
            expected_days=1,
        )
        self.assertEqual([item.timeSlot for item in result.days[0].activities], [
            "MORNING",
            "LUNCH",
            "EVENING",
        ])

    def test_duplicate_required_slot_is_rejected(self) -> None:
        with self.assertRaises(ItineraryValidationError):
            validate_schedule(
                schedule(
                    ("morning", "MORNING"),
                    ("lunch", "LUNCH"),
                    ("lunch", "LUNCH"),
                    ("evening", "EVENING"),
                ),
                PLACES,
                budget=1_000_000,
                expected_days=1,
            )

    def test_missing_required_slot_is_rejected(self) -> None:
        with self.assertRaises(ItineraryValidationError):
            validate_schedule(
                schedule(("morning", "MORNING"), ("evening", "EVENING")),
                PLACES,
                budget=1_000_000,
                expected_days=1,
            )

    def test_valid_schedule_passes_and_uses_supplied_prices(self) -> None:
        result = validate_schedule(
            schedule(
                ("morning", "MORNING"),
                ("lunch", "LUNCH"),
                ("evening", "EVENING"),
            ),
            PLACES,
            budget=750_000,
            expected_days=1,
        )
        self.assertEqual(len(result.days[0].activities), 3)

    def test_unknown_place_id_is_rejected(self) -> None:
        with self.assertRaises(ItineraryValidationError):
            validate_schedule(
                schedule(
                    ("unknown", "MORNING"),
                    ("lunch", "LUNCH"),
                    ("evening", "EVENING"),
                ),
                PLACES,
                budget=1_000_000,
                expected_days=1,
            )


if __name__ == "__main__":
    unittest.main()
