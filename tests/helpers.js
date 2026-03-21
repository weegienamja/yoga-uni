// tests/helpers.js
import {
  initDb,
  usersDb,
  coursesDb,
  sessionsDb,
  bookingsDb,
} from "../models/_db.js";
import { UserModel } from "../models/userModel.js";
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import bcrypt from "bcrypt";

export async function resetDb() {
  await initDb();
  await Promise.all([
    usersDb.remove({}, { multi: true }),
    coursesDb.remove({}, { multi: true }),
    sessionsDb.remove({}, { multi: true }),
    bookingsDb.remove({}, { multi: true }),
  ]);
  await Promise.all([
    usersDb.persistence.compactDatafile(),
    coursesDb.persistence.compactDatafile(),
    sessionsDb.persistence.compactDatafile(),
    bookingsDb.persistence.compactDatafile(),
  ]);
}

// Seed a minimal dataset used by multiple tests
export async function seedMinimal() {
  const passwordHash = await bcrypt.hash("testpass123", 10);

  const student = await UserModel.create({
    name: "Test Student",
    email: "student@test.local",
    passwordHash,
    role: "student",
  });
  const organiser = await UserModel.create({
    name: "Test Organiser",
    email: "organiser@test.local",
    passwordHash,
    role: "organiser",
  });
  const instructor = await UserModel.create({
    name: "Test Instructor",
    email: "instructor@test.local",
    passwordHash,
    role: "instructor",
  });

  const course = await CourseModel.create({
    title: "Test Course",
    level: "beginner",
    type: "WEEKLY_BLOCK",
    allowDropIn: true,
    startDate: "2026-02-02",
    endDate: "2026-04-20",
    instructorId: instructor._id,
    sessionIds: [],
    description: "A test course for E2E route testing.",
    price: 100,
    location: "Test Studio",
  });

  // Two sessions to keep tests fast
  const s1 = await SessionModel.create({
    courseId: course._id,
    startDateTime: new Date("2026-02-02T18:30:00").toISOString(),
    endDateTime: new Date("2026-02-02T19:45:00").toISOString(),
    capacity: 18,
    bookedCount: 0,
  });

  const s2 = await SessionModel.create({
    courseId: course._id,
    startDateTime: new Date("2026-02-09T18:30:00").toISOString(),
    endDateTime: new Date("2026-02-09T19:45:00").toISOString(),
    capacity: 18,
    bookedCount: 0,
  });

  await CourseModel.update(course._id, { sessionIds: [s1._id, s2._id] });

  return { student, organiser, instructor, course, sessions: [s1, s2] };
}

// Helper to get an authenticated agent (supertest agent with session cookie)
export async function loginAgent(app, request, email, password) {
  const agent = request.agent(app);
  await agent.post("/auth/login").send({ email, password });
  return agent;
}
