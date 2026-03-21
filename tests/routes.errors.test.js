import request from "supertest";
import { app } from "../index.js";
import { resetDb } from "./helpers.js";

describe("Edge cases", () => {
  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    await resetDb();
  });

  test("GET /courses/:id with bad id returns 404 HTML", async () => {
    const res = await request(app).get("/courses/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/html|text/);
  });

  test("POST /api/bookings/session with invalid sessionId returns error", async () => {
    const res = await request(app).post("/api/bookings/session").send({
      userId: "invalid-user",
      sessionId: "invalid-session",
    });
    expect([400, 404, 500]).toContain(res.status);
  });
});
