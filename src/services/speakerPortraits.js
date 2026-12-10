import pasteurTonyNgoma from "../assets/speakers/pasteur-tony-ngoma.png";
import anicetKimbagui from "../assets/speakers/anicet-kimbagui.png";
import marcSakala from "../assets/speakers/marc-sakala.png";

const SPEAKER_PORTRAITS = new Map([
  ["tony", pasteurTonyNgoma],
  ["ngoma", pasteurTonyNgoma],
  ["anicet", anicetKimbagui],
  ["kimbagui", anicetKimbagui],
  ["marc", marcSakala],
  ["sakala", marcSakala],
]);

export function getSpeakerPortrait(name) {
  const normalizedName = String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^(?:pasteur|pateur)\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  const exactMatch = SPEAKER_PORTRAITS.get(normalizedName);
  if (exactMatch) return exactMatch;

  return normalizedName
    .split(" ")
    .map((part) => SPEAKER_PORTRAITS.get(part))
    .find(Boolean) || "";
}
