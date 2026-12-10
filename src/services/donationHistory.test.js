import assert from "node:assert/strict";
import test from "node:test";
import {
  addDonationHistoryEntry,
  DONATION_HISTORY_KEY,
  DONATION_HISTORY_TTL_MS,
  readDonationHistory,
} from "./donationHistory.js";

function createStorage(initialValue = null) {
  const values = new Map(initialValue ? [[DONATION_HISTORY_KEY, initialValue]] : []);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("readDonationHistory removes entries older than 30 days", () => {
  const now = Date.parse("2026-11-24T12:00:00.000Z");
  const staleEntry = {
    id: 1,
    method: "mtn",
    amount: 1000,
    status: "pending_provider",
    createdAt: new Date(now - DONATION_HISTORY_TTL_MS - 1).toISOString(),
  };
  const storage = createStorage(JSON.stringify([staleEntry]));

  assert.deepEqual(readDonationHistory(storage, now), []);
  assert.equal(storage.getItem(DONATION_HISTORY_KEY), "[]");
});

test("addDonationHistoryEntry keeps recent records and replaces duplicate IDs", () => {
  const now = Date.parse("2026-11-24T12:00:00.000Z");
  const existingEntry = {
    id: 7,
    method: "mtn",
    amount: 1000,
    status: "pending_provider",
    createdAt: new Date(now - 1000).toISOString(),
  };
  const updatedEntry = { ...existingEntry, amount: 5000 };
  const storage = createStorage(JSON.stringify([existingEntry]));

  assert.deepEqual(addDonationHistoryEntry(storage, updatedEntry, now), [updatedEntry]);
});
