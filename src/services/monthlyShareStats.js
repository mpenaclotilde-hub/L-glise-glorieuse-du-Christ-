export const MONTHLY_APP_SHARE_UPDATED_EVENT = "egc:monthly-app-share-updated";
const MONTHLY_APP_SHARE_KEY = "egc_invitation_monthly_share";

export function getLocalMonthKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

export function readMonthlyAppShareCount(storage = window.localStorage, date = new Date()) {
  const saved = storage.getItem(MONTHLY_APP_SHARE_KEY);
  if (saved === null) return 0;

  const progress = JSON.parse(saved);
  if (
    !progress ||
    typeof progress !== "object" ||
    !/^\d{4}-\d{2}$/.test(progress.month) ||
    !Number.isSafeInteger(progress.count) ||
    progress.count < 0
  ) {
    throw new Error("Le compteur mensuel des partages est invalide.");
  }

  return progress.month === getLocalMonthKey(date) ? progress.count : 0;
}

export function recordMonthlyAppShare(storage = window.localStorage, date = new Date()) {
  const nextCount = readMonthlyAppShareCount(storage, date) + 1;
  if (!Number.isSafeInteger(nextCount)) {
    throw new Error("Le compteur mensuel des partages a atteint sa limite.");
  }

  storage.setItem(
    MONTHLY_APP_SHARE_KEY,
    JSON.stringify({ month: getLocalMonthKey(date), count: nextCount }),
  );
  return nextCount;
}
