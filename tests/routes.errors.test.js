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

  test("POST /api/bookings/session without auth redirects to login", async () => {
    const res = await request(app).post("/api/bookings/session").send({
      userId: "invalid-user",
      sessionId: "invalid-session",
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/auth/login");
  });
});
