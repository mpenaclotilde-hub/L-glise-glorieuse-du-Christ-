import assert from "node:assert/strict";
import test from "node:test";
import {
  getLocalMonthKey,
  readMonthlyAppShareCount,
  recordMonthlyAppShare,
} from "./monthlyShareStats.js";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("monthly share count increments and starts over in a new month", () => {
  const storage = createStorage();
  const january = new Date(2026, 0, 31);
  const february = new Date(2026, 1, 1);

  assert.equal(getLocalMonthKey(january), "2026-01");
  assert.equal(recordMonthlyAppShare(storage, january), 1);
  assert.equal(recordMonthlyAppShare(storage, january), 2);
  assert.equal(readMonthlyAppShareCount(storage, january), 2);
  assert.equal(readMonthlyAppShareCount(storage, february), 0);
  assert.equal(recordMonthlyAppShare(storage, february), 1);
});

test("monthly share count rejects malformed saved progress", () => {
  const storage = createStorage();
  storage.setItem("egc_invitation_monthly_share", JSON.stringify({ month: "2026-01", count: -1 }));

  assert.throws(() => readMonthlyAppShareCount(storage, new Date(2026, 0, 31)), /invalide/);
});
