import test from "node:test";
import assert from "node:assert/strict";
import { createApp, getAllowedOrigins } from "../app.js";

test("Express app health endpoint and protected route guards work", async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, "ok");

    const adminRes = await fetch(`${baseUrl}/api/admin/teams`);
    assert.equal(adminRes.status, 401);

    const adminRoomsRes = await fetch(`${baseUrl}/api/admin/rooms`);
    assert.equal(adminRoomsRes.status, 401);

    const adminResetRes = await fetch(`${baseUrl}/api/admin/reset-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secretKey: "test" })
    });
    assert.equal(adminResetRes.status, 401);

    const adminStartRes = await fetch(`${baseUrl}/api/admin/start-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ durationMinutes: 150 })
    });
    assert.equal(adminStartRes.status, 401);

    const adminStageAccessRes = await fetch(`${baseUrl}/api/admin/teams/123/stage-access`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stages: ["bonus"], bypassEventWait: true })
    });
    assert.equal(adminStageAccessRes.status, 401);

    const roomAdminRes = await fetch(`${baseUrl}/api/room-admin/board`);
    assert.equal(roomAdminRes.status, 401);

    const teamRes = await fetch(`${baseUrl}/api/team/progress`);
    assert.equal(teamRes.status, 401);

    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("getAllowedOrigins parses separate Team, Admin, and Room Admin URLs", () => {
  const prev = {
    CLIENT_URLS: process.env.CLIENT_URLS,
    CLIENT_URL: process.env.CLIENT_URL,
    TEAM_URL: process.env.TEAM_URL,
    ADMIN_URL: process.env.ADMIN_URL,
    ROOM_ADMIN_URL: process.env.ROOM_ADMIN_URL
  };

  try {
    process.env.CLIENT_URLS = "https://play.b2b.app/, https://admin.b2b.app";
    process.env.ROOM_ADMIN_URL = "https://room.b2b.app/";
    delete process.env.CLIENT_URL;
    delete process.env.TEAM_URL;
    delete process.env.ADMIN_URL;

    assert.deepEqual(getAllowedOrigins(), [
      "https://play.b2b.app",
      "https://admin.b2b.app",
      "https://room.b2b.app"
    ]);
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
