export function getNextDirectTime(announcements, now = Date.now()) {
  if (!Array.isArray(announcements)) return null;

  const schedule = announcements.find((announcement) => {
    if (!announcement?.countdownEnabled || !announcement.directDay || !announcement.directTime) {
      return false;
    }

    const [hour, minute] = announcement.directTime.split(":").map(Number);
    const day = Number(announcement.directDay);
    return (
      Number.isInteger(day) &&
      day >= 1 &&
      day <= 7 &&
      Number.isInteger(hour) &&
      hour >= 0 &&
      hour <= 23 &&
      Number.isInteger(minute) &&
      minute >= 0 &&
      minute <= 59
    );
  });
  if (!schedule) return null;

  const [hour, minute] = schedule.directTime.split(":").map(Number);
  const targetDay = Number(schedule.directDay);
  const localParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Brazzaville",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type) => localParts.find((item) => item.type === type)?.value;
  const year = Number(part("year"));
  const month = Number(part("month"));
  const day = Number(part("day"));
  const currentHour = Number(part("hour"));
  const currentMinute = Number(part("minute"));
  const currentSecond = Number(part("second"));
  const weekdayByName = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  const currentDay = weekdayByName[part("weekday")];
  if (!year || !month || !day || !currentDay) return null;

  const milliseconds = ((now % 1000) + 1000) % 1000;
  const localNow =
    Date.UTC(year, month - 1, day, currentHour, currentMinute, currentSecond) + milliseconds;
  const daysUntil = (targetDay - currentDay + 7) % 7;
  let target = Date.UTC(year, month - 1, day + daysUntil, hour, minute);
  if (target <= localNow) target += 7 * 24 * 60 * 60 * 1000;

  return now + (target - localNow);
}
