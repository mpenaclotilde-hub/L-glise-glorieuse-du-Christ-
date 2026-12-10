import { API_URL } from "./apiConfig.js";

export const LIVE_CACHE_KEY = "egc-live-status";

export function readCachedLiveStatus() {
  try {
    const data = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || "null");
    if (!data || typeof data.actif !== "boolean") return null;

    if (
      (data.actif && !/^[\w-]{11}$/.test(data.videoId || "")) ||
      (!data.actif && typeof data.url !== "string")
    ) {
      console.error("Le statut du direct en cache est invalide.");
      return null;
    }

    return data;
  } catch (error) {
    console.error("Impossible de lire le statut du direct en cache :", error);
    return null;
  }
}

export async function fetchLiveStatus(signal) {
  const response = await fetch(`${API_URL}/api/live`, { signal });
  const data = await response.json();
  if (!response.ok || typeof data?.actif !== "boolean") {
    throw new Error(data?.message || "Réponse de statut du direct invalide.");
  }
  if (
    (data.actif && !/^[\w-]{11}$/.test(data.videoId || "")) ||
    (!data.actif && typeof data.url !== "string")
  ) {
    throw new Error("Réponse de statut du direct invalide.");
  }

  return data;
}
