import { TimeSlot } from '@prisma/client';

type GenerateInput = {
  destination: string;
  days: number;
  budget: number;
  style: string;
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

class AiItineraryService {
  async generate(input: GenerateInput): Promise<AiSchedule> {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
    let response: Response;

    try {
      response = await fetch(`${aiServiceUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
    } catch (error) {
      throw getError(
        502,
        `Không thể kết nối AI Service: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }

    const payload = await response.json().catch(() => null) as
      | Partial<AiSchedule> & { detail?: string; message?: string }
      | null;

    if (!response.ok) {
      throw getError(
        502,
        payload?.detail || payload?.message || 'AI Service không thể tạo lịch trình'
      );
    }

    if (!payload || !Array.isArray(payload.days)) {
      throw getError(502, 'AI Service trả về dữ liệu lịch trình không hợp lệ');
    }

    const schedule: AiSchedule = {
      days: payload.days.map((day) => ({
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
