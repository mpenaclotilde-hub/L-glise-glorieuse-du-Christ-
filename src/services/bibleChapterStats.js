export const BIBLE_PROGRESS_KEY = "egc_bible_reading_progress";
export const BIBLE_CHAPTER_PROGRESS_UPDATED_EVENT =
  "egc:bible-chapter-progress-updated";

export function readCompletedBibleChapterCount(storage = window.localStorage) {
  const saved = storage.getItem(BIBLE_PROGRESS_KEY);
  if (saved === null) return 0;

  const chapterIds = JSON.parse(saved);
  if (
    !Array.isArray(chapterIds) ||
    chapterIds.some((chapterId) => typeof chapterId !== "string")
  ) {
    throw new Error("La progression des chapitres bibliques est invalide.");
  }

  return new Set(chapterIds).size;
}
