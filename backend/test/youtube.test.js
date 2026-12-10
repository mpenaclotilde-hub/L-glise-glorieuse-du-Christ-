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
  const liveStatus = await response.json();
  assert.equal(liveStatus.actif, true);
  assert.equal(liveStatus.youtube.actif, true);
  assert.equal(liveStatus.youtube.visible, true);
  assert.equal(liveStatus.youtube.videoId, "livevideo01");
  assert.equal(liveStatus.youtube.viewerCount, null);
  assert.equal(liveStatus.privateLive.actif, false);

  const login = await fetch(`${baseUrl}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const { token } = await login.json();
  const adminHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const hidden = await fetch(`${baseUrl}/api/admin/live/youtube-visibility`, {
    method: "PATCH",
    headers: adminHeaders,
    body: JSON.stringify({ visible: false }),
  });
  assert.equal(hidden.status, 200);
  assert.deepEqual(await hidden.json(), { success: true, visible: false });

  const hiddenStatusResponse = await fetch(`${baseUrl}/api/live`);
  const hiddenStatus = await hiddenStatusResponse.json();
  assert.equal(hiddenStatus.actif, false);
  assert.equal(hiddenStatus.youtube.actif, true);
  assert.equal(hiddenStatus.youtube.visible, false);

  const adminStatus = await fetch(`${baseUrl}/api/admin/live`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(adminStatus.status, 200);
  assert.equal((await adminStatus.json()).youtube.visible, false);
});
