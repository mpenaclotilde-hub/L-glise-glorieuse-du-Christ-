export const DONATION_HISTORY_KEY = "egc_donation_history_v1";
export const DONATION_HISTORY_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const METHODS = new Set(["mtn", "airtel", "bank", "paypal"]);
const STATUSES = new Set(["pending_provider", "pending", "succeeded", "failed"]);

function isValidEntry(entry) {
  return entry
    && (typeof entry.id === "string" || typeof entry.id === "number")
    && METHODS.has(entry.method)
    && Number.isSafeInteger(entry.amount)
    && entry.amount >= 100
    && STATUSES.has(entry.status)
    && Number.isFinite(Date.parse(entry.createdAt));
}

export function readDonationHistory(storage = globalThis.localStorage, now = Date.now()) {
  const serialized = storage.getItem(DONATION_HISTORY_KEY);
  if (!serialized) return [];

  const entries = JSON.parse(serialized);
  if (!Array.isArray(entries)) {
    throw new TypeError("Le format de l’historique des dons est invalide.");
  }

  const cutoff = now - DONATION_HISTORY_TTL_MS;
  const recentEntries = entries.filter((entry) => {
    if (!isValidEntry(entry)) return false;
    const createdAt = Date.parse(entry.createdAt);
    return createdAt >= cutoff && createdAt <= now;
  });

  if (recentEntries.length !== entries.length) {
    storage.setItem(DONATION_HISTORY_KEY, JSON.stringify(recentEntries));
  }

  return recentEntries;
}

export function addDonationHistoryEntry(
  storage = globalThis.localStorage,
  entry,
  now = Date.now(),
) {
  if (!isValidEntry(entry)) {
    throw new TypeError("L’entrée de l’historique des dons est invalide.");
  }

  const recentEntries = readDonationHistory(storage, now);
  const nextEntries = [
    entry,
    ...recentEntries.filter((current) => String(current.id) !== String(entry.id)),
  ].slice(0, 100);
  storage.setItem(DONATION_HISTORY_KEY, JSON.stringify(nextEntries));
  return nextEntries;
}
