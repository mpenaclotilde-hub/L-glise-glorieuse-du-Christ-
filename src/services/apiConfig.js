const PRODUCTION_API_URL = "https://optimistic-enjoyment-production-8de52330.up.railway.app";

export const API_URL = (
  import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? "http://localhost:8080" : PRODUCTION_API_URL)
).replace(/\/+$/, "");

export const YOUTUBE_CHANNEL_URL =
  import.meta.env.VITE_YOUTUBE_CHANNEL_URL
  || "https://www.youtube.com/@egliseglorieuseduchrist";
