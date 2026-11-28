const SUNDAY_TITLE_PATTERN = /\bdimanche\b|\bculte\b.*\bdimanche\b|\bdimanche\b.*\bculte\b/i;
const DATE_PATTERN = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/;

function decodeXml(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function getElement(entry, name) {
  const match = entry.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return match ? decodeXml(match[1].trim()) : "";
}

function getVideoDate(title, published) {
  const titleDate = title.match(DATE_PATTERN);
  if (titleDate) {
    return `${titleDate[3]}-${titleDate[2].padStart(2, "0")}-${titleDate[1].padStart(2, "0")}`;
  }
  const date = new Date(published);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function getSundayOfMonth(dateValue) {
  const date = new Date(`${dateValue}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return Math.ceil(date.getUTCDate() / 7);
}

export function parseChannelFeedVideos(xml) {
  const videos = [];
  const seenIds = new Set();
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = getElement(entry, "yt:videoId");
    const title = getElement(entry, "title");
    const published = getElement(entry, "published");
    if (!/^[\w-]{11}$/.test(id) || !title || seenIds.has(id)) continue;

    seenIds.add(id);
    const date = getVideoDate(title, published);
    videos.push({
      id,
      title,
      published,
      date,
      sundayOfMonth: date && SUNDAY_TITLE_PATTERN.test(title) ? getSundayOfMonth(date) : null,
    });
  }
  return videos;
}

export function parseYouTubePlaylistVideos(items) {
  const videos = [];
  const seenIds = new Set();
  for (const item of items) {
    const snippet = item?.snippet;
    const id = snippet?.resourceId?.videoId;
    const title = snippet?.title;
    if (!/^[\w-]{11}$/.test(id || "") || !title || seenIds.has(id)) continue;

    seenIds.add(id);
    const published = snippet.publishedAt || null;
    const date = published ? getVideoDate(title, published) : null;
    videos.push({
      id,
      title,
      published,
      date,
      sundayOfMonth: date && SUNDAY_TITLE_PATTERN.test(title) ? getSundayOfMonth(date) : null,
    });
  }
  return videos;
}

export function parseSundayVideos(xml, limit = 4) {
  const seenDates = new Set();
  return parseChannelFeedVideos(xml).filter((video) => {
    if (!video.sundayOfMonth || !video.date || seenDates.has(video.date)) return false;
    seenDates.add(video.date);
    return true;
  }).slice(0, limit);
}

export function parseChannelVideos(html) {
  const videos = [];
  const seenIds = new Set();
  for (const match of html.matchAll(/"videoId":"([\w-]{11})"/g)) {
    const id = match[1];
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    videos.push({
      id,
      title: "Vidéo de l’église",
      published: null,
      date: null,
    });
  }
  return videos;
}

export function parseLiveVideo(html) {
  const liveMarker = /"isLive(?:Now|Content)?":true|"badges":\[\{[^}]*"label":"LIVE"/i;
  if (!liveMarker.test(html)) return null;
  const match = html.match(/"videoId":"([\w-]{11})"/);
  return match ? { actif: true, videoId: match[1] } : null;
}
