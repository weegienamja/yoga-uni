import request from "supertest";
import { app } from "../index.js";
import { resetDb, seedMinimal } from "./helpers.js";

describe("SSR view routes", () => {
  let data;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    await resetDb();
    data = await seedMinimal();
  });

  test("GET / (home) renders HTML", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/Courses|Welcome/i);
  });

  test("GET /about renders about page", async () => {
    const res = await request(app).get("/about");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/About/i);
  });

  test("GET /courses (list page) renders HTML and shows Test Course", async () => {
    const res = await request(app).get("/courses");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/Test Course/);
  });

  test("GET /courses/:id (detail page) renders HTML", async () => {
    const res = await request(app).get(`/courses/${data.course._id}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/Test Course/);
  });

  test("GET /auth/login renders login form", async () => {
    const res = await request(app).get("/auth/login");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/Login/i);
  });

  test("GET /auth/register renders registration form", async () => {
    const res = await request(app).get("/auth/register");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/Register/i);
  });

  test("POST /auth/login with valid credentials redirects", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "student@test.local", password: "testpass123" });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/");
  });

  test("POST /auth/login with invalid credentials shows error", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "student@test.local", password: "wrongpassword" });
    expect(res.status).toBe(401);
    expect(res.text).toMatch(/Invalid email or password/i);
  });

  test("POST /courses/:id/book requires authentication", async () => {
    const res = await request(app).post(`/courses/${data.course._id}/book`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/auth/login");
  });

  test("Authenticated user can book a course", async () => {
    const agent = request.agent(app);
    await agent
      .post("/auth/login")
      .send({ email: "student@test.local", password: "testpass123" });
    const res = await agent.post(`/courses/${data.course._id}/book`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/\/bookings\//);
  });

  test("GET /admin requires organiser role", async () => {
    // Unauthenticated
    const res = await request(app).get("/admin");
    expect(res.status).toBe(302);

    // Student role
    const studentAgent = request.agent(app);
    await studentAgent
      .post("/auth/login")
      .send({ email: "student@test.local", password: "testpass123" });
    const studentRes = await studentAgent.get("/admin");
    expect(studentRes.status).toBe(403);

    // Organiser role
    const organiserAgent = request.agent(app);
    await organiserAgent
      .post("/auth/login")
      .send({ email: "organiser@test.local", password: "testpass123" });
    const organiserRes = await organiserAgent.get("/admin");
    expect(organiserRes.status).toBe(200);
    expect(organiserRes.text).toMatch(/Admin Dashboard/i);
  });
});
