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

function extractJsonObject(source, openIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = openIndex; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
    } else if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(openIndex, index + 1);
    }
  }

  return null;
}

function containsLiveMarker(value) {
  if (!value || typeof value !== "object") return false;
  if (
    value.isLiveNow === true
    || value.isLiveContent === true
    || value.isLive === true
    || value.liveBroadcastContent === "live"
    || value.label === "LIVE"
    || value.style === "BADGE_STYLE_TYPE_LIVE_NOW"
    || value.style === "LIVE"
  ) {
    return true;
  }
  return Object.values(value).some(containsLiveMarker);
}

function getRedirectedLiveVideoId(finalUrl) {
  if (typeof finalUrl !== "string") return null;
  try {
    const url = new URL(finalUrl);
    if (
      !["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
      || url.pathname !== "/watch"
    ) {
      return null;
    }
    const videoId = url.searchParams.get("v");
    return /^[\w-]{11}$/.test(videoId || "") ? videoId : null;
  } catch {
    return null;
  }
}

export function parseLiveVideo(html, finalUrl) {
  const redirectedVideoId = getRedirectedLiveVideoId(finalUrl);
  if (redirectedVideoId) return { actif: true, videoId: redirectedVideoId };

  const renderers = /"(?:videoRenderer|gridVideoRenderer|videoDetails)"\s*:\s*\{/g;
  for (const match of html.matchAll(renderers)) {
    const openIndex = html.indexOf("{", match.index);
    const json = extractJsonObject(html, openIndex);
    if (!json) continue;

    try {
      const renderer = JSON.parse(json);
      if (
        /^[\w-]{11}$/.test(renderer.videoId || "")
        && containsLiveMarker(renderer)
      ) {
        return { actif: true, videoId: renderer.videoId };
      }
    } catch {
      continue;
    }
  }

  return null;
}
