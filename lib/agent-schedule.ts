import {
  fromZonedTime,
  toZonedTime,
} from "date-fns-tz";

export function calculateNextDailyRun({
  time,
  timezone,
  after = new Date(),
}: {
  time: string;
  timezone: string;
  after?: Date;
}) {
  const [hour, minute] = time
    .split(":")
    .map(Number);

  const localAfter = toZonedTime(
    after,
    timezone,
  );

  const localCandidate = new Date(localAfter);

  localCandidate.setHours(
    hour,
    minute,
    0,
    0,
  );

  let candidateUtc = fromZonedTime(
    localCandidate,
    timezone,
  );

  // Today's scheduled time has passed.
  if (candidateUtc <= after) {
    localCandidate.setDate(
      localCandidate.getDate() + 1,
    );

    candidateUtc = fromZonedTime(
      localCandidate,
      timezone,
    );
  }

  return candidateUtc;
}

export type AgentRunFrequency = "hourly" | "daily" | "weekly" | "monthly";

export function calculateNextScheduledRun({
  time,
  frequency,
  timezone,
  after = new Date(),
}: {
  time: string;
  frequency: AgentRunFrequency;
  timezone: string;
  after?: Date;
}): Date {
  if (frequency === "daily") {
    return calculateNextDailyRun({ time, timezone, after });
  }

  const [hour, minute] = time.split(":").map(Number);
  if (
    !/^\d{2}:\d{2}$/.test(time) ||
    !Number.isInteger(hour) || hour < 0 || hour > 23 ||
    !Number.isInteger(minute) || minute < 0 || minute > 59
  ) {
    throw new RangeError("time must be a valid 24-hour time in HH:mm format.");
  }
  if (Number.isNaN(after.getTime())) {
    throw new RangeError("after must be a valid Date.");
  }
  // Validate the timezone before using it to calculate a run date.
  new Intl.DateTimeFormat("en-US", { timeZone: timezone });

  const localAfter = toZonedTime(after, timezone);
  const localCandidate = new Date(localAfter);

  if (frequency === "hourly") {
    // Hourly schedules use the selected minute of each hour.
    localCandidate.setMinutes(minute, 0, 0);
    if (fromZonedTime(localCandidate, timezone) <= after) {
      localCandidate.setHours(localCandidate.getHours() + 1);
    }
    return fromZonedTime(localCandidate, timezone);
  }

  localCandidate.setHours(hour, minute, 0, 0);
  if (fromZonedTime(localCandidate, timezone) > after) {
    return fromZonedTime(localCandidate, timezone);
  }

  if (frequency === "weekly") {
    localCandidate.setDate(localCandidate.getDate() + 7);
  } else {
    // Monthly schedules repeat on the same day, clamped to month end.
    const scheduledDay = localCandidate.getDate();
    localCandidate.setDate(1);
    localCandidate.setMonth(localCandidate.getMonth() + 1);
    const lastDayOfMonth = new Date(
      localCandidate.getFullYear(),
      localCandidate.getMonth() + 1,
      0,
    ).getDate();
    localCandidate.setDate(Math.min(scheduledDay, lastDayOfMonth));
  }

  return fromZonedTime(localCandidate, timezone);
}
