from typing import List

from pydantic import BaseModel, Field


class AvailablePlace(BaseModel):
    id: str
    name: str
    category: str
    priceRange: float


class ScheduleRequest(BaseModel):
    destination: str
    days: int = Field(..., gt=0)
    budget: float = Field(..., ge=0)
    style: str


class ActivityItem(BaseModel):
    place_id: str
    timeSlot: str
    note: str


class DayPlan(BaseModel):
    dayNumber: int
    activities: List[ActivityItem]


class ScheduleResponse(BaseModel):
    days: List[DayPlan]
