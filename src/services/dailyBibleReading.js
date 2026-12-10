export const DAILY_BIBLE_READ_EVENT = "egc:daily-bible-read";
const DAILY_BIBLE_READ_KEY = "egc_daily_bible_read_date";

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function hasReadBibleToday() {
  return window.localStorage.getItem(DAILY_BIBLE_READ_KEY) === getLocalDateKey();
}

export function markBibleReadToday() {
  try {
    window.localStorage.setItem(DAILY_BIBLE_READ_KEY, getLocalDateKey());
    window.dispatchEvent(new Event(DAILY_BIBLE_READ_EVENT));
    return true;
  } catch (error) {
    console.error("Impossible d’enregistrer la lecture biblique du jour :", error);
    return false;
  }
}
