import { TimeSlot } from '@prisma/client';

type GenerateInput = {
  destination: string;
  days: number;
  budget: number;
  style: string;
  /** Optional user preferences — used as AI context hints, not overriding user input */
  userPreferences?: {
    travelStyle?: string | null;
    preferredBudget?: string | null;
    interests?: string[];
    preferredRegions?: string[];
    preferredTripDuration?: number | null;
  };
};

type AiActivity = {
  place_id: string;
  timeSlot: TimeSlot;
  note?: string | null;
};

type AiSchedule = {
  days: Array<{
    dayNumber: number;
    activities: AiActivity[];
  }>;
};

function isTimeSlot(value: unknown): value is TimeSlot {
  return Object.values(TimeSlot).includes(value as TimeSlot);
}

function getError(status: number, message: string) {
  const error: Error & { status?: number } = new Error(message);
  error.status = status;
  return error;
}

/**
 * Build a style hint string that merges the user's form input with their
 * saved preferences. The form input (style param) always takes priority.
 * Preferences are appended as supplementary context for the AI agents.
 */
function buildStyleWithPreferences(input: GenerateInput): string {
  const parts: string[] = [input.style];
  const pref = input.userPreferences;

  if (!pref) return input.style;

  if (pref.travelStyle) parts.push(`travel style: ${pref.travelStyle}`);
  if (pref.preferredBudget) parts.push(`budget preference: ${pref.preferredBudget}`);
  if (pref.interests && pref.interests.length > 0) {
    parts.push(`interests: ${pref.interests.join(', ')}`);
  }
  if (pref.preferredRegions && pref.preferredRegions.length > 0) {
    parts.push(`preferred regions: ${pref.preferredRegions.join(', ')}`);
  }

  return parts.filter(Boolean).join('; ');
}

class AiItineraryService {
  async generate(input: GenerateInput): Promise<AiSchedule> {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
    let response: Response;

    // Merge user preferences into the style hint (preferences are supplementary)
    const enrichedStyle = buildStyleWithPreferences(input);

    // Determine effective budget hint:
    // - If user entered a specific budget in the form, use it.
    // - preferredBudget from profile is only informational; the actual number wins.
    const payload = {
      destination: input.destination,
      days: input.days,
      budget: input.budget,
      style: enrichedStyle,
    };

    try {
      response = await fetch(`${aiServiceUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      throw getError(
        502,
        `Không thể kết nối AI Service: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }

    const responsePayload = await response.json().catch(() => null) as
      | Partial<AiSchedule> & { detail?: string; message?: string }
      | null;

    if (!response.ok) {
      throw getError(
        502,
        responsePayload?.detail || responsePayload?.message || 'AI Service không thể tạo lịch trình'
      );
    }

    if (!responsePayload || !Array.isArray(responsePayload.days)) {
      throw getError(502, 'AI Service trả về dữ liệu lịch trình không hợp lệ');
    }

    const schedule: AiSchedule = {
      days: responsePayload.days.map((day) => ({
        dayNumber: day.dayNumber,
        activities: Array.isArray(day.activities)
          ? day.activities.map((activity) => ({
            place_id: activity.place_id,
            timeSlot: activity.timeSlot,
            note: activity.note || null,
          }))
          : [],
      })),
    };

    for (const day of schedule.days) {
      if (!Number.isInteger(day.dayNumber) || day.dayNumber < 1) {
        throw getError(502, 'AI Service trả về dayNumber không hợp lệ');
      }
      for (const activity of day.activities) {
        if (!activity.place_id || !isTimeSlot(activity.timeSlot)) {
          throw getError(502, 'AI Service trả về hoạt động không hợp lệ');
        }
      }
    }

    return schedule;
  }
}

export default new AiItineraryService();
