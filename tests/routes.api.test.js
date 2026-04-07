import request from "supertest";
import { app } from "../index.js";
import { resetDb, seedMinimal } from "./helpers.js";

describe("JSON API routes", () => {
  let data;
  let organiserAgent;
  let studentAgent;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    await resetDb();
    data = await seedMinimal();

    // Create authenticated agents
    organiserAgent = request.agent(app);
    await organiserAgent
      .post("/auth/login")
      .send({ email: "organiser@test.local", password: "testpass123" });

    studentAgent = request.agent(app);
    await studentAgent
      .post("/auth/login")
      .send({ email: "student@test.local", password: "testpass123" });
  });

  // COURSES
  test("GET /api/courses returns array of courses", async () => {
    const res = await request(app).get("/api/courses");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(Array.isArray(res.body.courses)).toBe(true);
    expect(res.body.courses.some((c) => c.title === "Test Course")).toBe(true);
  });

  test("POST /api/courses requires organiser auth", async () => {
    const payload = {
      title: "Unauth Course",
      level: "advanced",
      type: "WEEKEND_WORKSHOP",
    };
    const res = await request(app).post("/api/courses").send(payload);
    expect(res.status).toBe(302); // redirects to login
  });

  test("POST /api/courses creates a course (organiser)", async () => {
    const payload = {
      title: "API Created Course",
      level: "advanced",
      type: "WEEKEND_WORKSHOP",
      allowDropIn: false,
      startDate: "2026-05-01",
      endDate: "2026-05-02",
      instructorId: data.instructor._id,
      description: "Created via API route.",
      price: 80,
      location: "Test Studio",
    };
    const res = await organiserAgent.post("/api/courses").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.course).toBeDefined();
    expect(res.body.course.title).toBe("API Created Course");
  });

  test("GET /api/courses/:id returns course + sessions", async () => {
    const res = await request(app).get(`/api/courses/${data.course._id}`);
    expect(res.status).toBe(200);
    expect(res.body.course._id).toBe(data.course._id);
    expect(Array.isArray(res.body.sessions)).toBe(true);
    expect(res.body.sessions.length).toBe(2);
  });

  // SESSIONS
  test("POST /api/sessions creates a session (organiser)", async () => {
    const payload = {
      courseId: data.course._id,
      startDateTime: new Date("2026-02-16T18:30:00").toISOString(),
      endDateTime: new Date("2026-02-16T19:45:00").toISOString(),
      capacity: 16,
      bookedCount: 0,
    };
    const res = await organiserAgent.post("/api/sessions").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.session).toBeDefined();
    expect(res.body.session.courseId).toBe(data.course._id);
  });

  test("GET /api/sessions/by-course/:courseId returns sessions array", async () => {
    const res = await request(app).get(
      `/api/sessions/by-course/${data.course._id}`
    );
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.sessions)).toBe(true);
    expect(res.body.sessions.length).toBeGreaterThanOrEqual(2);
  });

  // BOOKINGS
  test("POST /api/bookings/course creates a course booking (CONFIRMED or WAITLISTED)", async () => {
    const res = await studentAgent.post("/api/bookings/course").send({
      userId: data.student._id,
      courseId: data.course._id,
    });
    expect(res.status).toBe(201);
    expect(res.body.booking).toBeDefined();
    expect(res.body.booking.type).toBe("COURSE");
    expect(["CONFIRMED", "WAITLISTED"]).toContain(res.body.booking.status);
  });

  test("POST /api/bookings/session creates a session booking (CONFIRMED or WAITLISTED)", async () => {
    const res = await studentAgent.post("/api/bookings/session").send({
      userId: data.student._id,
      sessionId: data.sessions[0]._id,
    });
    expect(res.status).toBe(201);
    expect(res.body.booking).toBeDefined();
    expect(res.body.booking.type).toBe("SESSION");
    expect(["CONFIRMED", "WAITLISTED"]).toContain(res.body.booking.status);
  });

  test("DELETE /api/bookings/:id cancels a booking", async () => {
    const create = await studentAgent.post("/api/bookings/session").send({
      userId: data.student._id,
      sessionId: data.sessions[1]._id,
    });
    expect(create.status).toBe(201);
    const bookingId = create.body.booking._id;

    const del = await studentAgent.delete(`/api/bookings/${bookingId}`);
    expect(del.status).toBe(200);
    expect(del.body.booking.status).toBe("CANCELLED");
  });

  test("POST /api/bookings/course requires auth", async () => {
    const res = await request(app).post("/api/bookings/course").send({
      userId: data.student._id,
      courseId: data.course._id,
    });
    expect(res.status).toBe(302);
  });
});
