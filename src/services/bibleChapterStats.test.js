import assert from "node:assert/strict";
import test from "node:test";
import {
  BIBLE_PROGRESS_KEY,
  readCompletedBibleChapterCount,
} from "./bibleChapterStats.js";

function createStorage(savedValue = null) {
  return {
    getItem(key) {
      return key === BIBLE_PROGRESS_KEY ? savedValue : null;
    },
  };
}

test("completed Bible chapter count ignores duplicate chapter IDs", () => {
  const storage = createStorage(
    JSON.stringify(["Jean::1", "Jean::1", "Psaumes::23"]),
  );

  assert.equal(readCompletedBibleChapterCount(storage), 2);
});

test("completed Bible chapter count rejects malformed saved progress", () => {
  assert.throws(
    () => readCompletedBibleChapterCount(createStorage(JSON.stringify([1]))),
    /invalide/,
  );
});
