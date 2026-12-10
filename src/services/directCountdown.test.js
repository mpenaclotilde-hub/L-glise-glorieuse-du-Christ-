import assert from "node:assert/strict";
import test from "node:test";
import { getNextDirectTime } from "./directCountdown.js";

test("direct countdown uses the weekly Brazzaville schedule", () => {
  const tuesdayAtNoon = Date.parse("2026-12-01T11:00:00.000Z");
  const sundayAtNineThirty = Date.parse("2026-12-06T08:30:00.000Z");

  assert.equal(
    getNextDirectTime(
      [{ countdownEnabled: true, directDay: "7", directTime: "09:30" }],
      tuesdayAtNoon,
    ),
    sundayAtNineThirty,
  );
});

test("direct countdown rolls to the following week at the scheduled time", () => {
  const sundayAtNineThirty = Date.parse("2026-12-06T08:30:00.000Z");
  const followingSundayAtNineThirty = Date.parse("2026-12-13T08:30:00.000Z");

  assert.equal(
    getNextDirectTime(
      [{ countdownEnabled: true, directDay: "7", directTime: "09:30" }],
      sundayAtNineThirty,
    ),
    followingSundayAtNineThirty,
  );
});

test("direct countdown requires an enabled announcement with a valid schedule", () => {
  assert.equal(getNextDirectTime([]), null);
  assert.equal(
    getNextDirectTime([{ countdownEnabled: false, directDay: "7", directTime: "09:30" }]),
    null,
  );
  assert.equal(
    getNextDirectTime([{ countdownEnabled: true, directDay: "8", directTime: "09:30" }]),
    null,
  );
});
