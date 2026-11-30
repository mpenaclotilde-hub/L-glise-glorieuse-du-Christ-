import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createApp } from "../src/app.js";
import { parseLiveVideo } from "../src/youtube.js";

const ADMIN_EMAIL = "admin@example.org";
const ADMIN_PASSWORD = "test-password-that-is-long-enough";
const JWT_SECRET = "unit-test-jwt-secret-with-at-least-32-characters";

test("parseLiveVideo uses YouTube's redirected live video instead of an unrelated page video", () => {
  const html = '{"videoId":"oldvideo123","isLiveNow":true}';

  assert.deepEqual(
    parseLiveVideo(html, "https://www.youtube.com/watch?v=livevideo01"),
    { actif: true, videoId: "livevideo01" },
  );
});

test("parseLiveVideo selects the video renderer that carries the live marker", () => {
  const html = [
    '{"videoRenderer":{"videoId":"oldvideo123","title":{"simpleText":"Replay"}}}',
    '{"videoRenderer":{"videoId":"livevideo01","badges":[{"metadataBadgeRenderer":{"style":"BADGE_STYLE_TYPE_LIVE_NOW","label":"LIVE"}}]}}',
  ].join(",");

  assert.deepEqual(parseLiveVideo(html), { actif: true, videoId: "livevideo01" });
});

test("parseLiveVideo ignores unrelated live markers and video IDs", () => {
  const html = '{"videoId":"oldvideo123","isLiveNow":true}';

  assert.equal(parseLiveVideo(html, "https://www.youtube.com/@egliseglorieuseduchrist/live"), null);
});

test("live endpoint returns the redirected video and prevents stale caching", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "egc-live-test-"));
  const { app, db } = createApp({
    databasePath: path.join(directory, "test.sqlite"),
    jwtSecret: JWT_SECRET,
    adminEmail: ADMIN_EMAIL,
    adminPassword: ADMIN_PASSWORD,
    fetchYouTubeFeed: async () => ({
      ok: true,
      url: "https://www.youtube.com/watch?v=livevideo01",
      text: async () => '{"videoId":"oldvideo123","isLiveNow":true}',
    }),
  });
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    db.close();
    await rm(directory, { recursive: true, force: true });
  });

  const response = await fetch(`${baseUrl}/api/live`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { actif: true, videoId: "livevideo01" });
});
