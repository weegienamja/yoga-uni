// seed/seed.js
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  initDb,
  usersDb,
  coursesDb,
  sessionsDb,
  bookingsDb,
} from "../models/_db.js";
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import { UserModel } from "../models/userModel.js";
import bcrypt from "bcrypt";

const iso = (d) => new Date(d).toISOString();
const SALT_ROUNDS = 10;

async function wipeAll() {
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

async function createOrganiser() {
  const passwordHash = await bcrypt.hash("admin123", SALT_ROUNDS);
  return UserModel.create({
    name: "Studio Admin",
    email: "admin@yoga.local",
    passwordHash,
    role: "organiser",
  });
}

async function createDemoStudent() {
  const passwordHash = await bcrypt.hash("student123", SALT_ROUNDS);
  return UserModel.create({
    name: "Fiona",
    email: "fiona@student.local",
    passwordHash,
    role: "student",
  });
}

async function createWeekendWorkshop(instructorId) {
  const course = await CourseModel.create({
    title: "Winter Mindfulness Workshop",
    level: "beginner",
    type: "WEEKEND_WORKSHOP",
    allowDropIn: false,
    startDate: "2026-01-10",
    endDate: "2026-01-11",
    instructorId,
    sessionIds: [],
    description:
      "Two days of breath work, posture alignment, and guided meditation. Perfect for beginners looking to establish a mindfulness practice.",
    price: 120,
    location: "Main Studio, 42 Harmony Lane, Glasgow",
  });

  const base = new Date("2026-01-10T09:00:00");
  const sessions = [];
  for (let i = 0; i < 5; i++) {
    const start = new Date(base.getTime() + i * 2 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: iso(start),
      endDateTime: iso(end),
      capacity: 20,
      bookedCount: 0,
      location: "Main Studio",
    });
    sessions.push(s);
  }
  await CourseModel.update(course._id, {
    sessionIds: sessions.map((s) => s._id),
  });
  return { course, sessions };
}

async function createWeeklyBlock(instructorId) {
  const course = await CourseModel.create({
    title: "12-Week Vinyasa Flow",
    level: "intermediate",
    type: "WEEKLY_BLOCK",
    allowDropIn: true,
    startDate: "2026-02-02",
    endDate: "2026-04-20",
    instructorId,
    sessionIds: [],
    description:
      "Progressive sequences building strength and flexibility over 12 weeks. Drop-in sessions available for experienced practitioners.",
    price: 150,
    location: "Studio B, 42 Harmony Lane, Glasgow",
  });

  const first = new Date("2026-02-02T18:30:00");
  const sessions = [];
  for (let i = 0; i < 12; i++) {
    const start = new Date(first.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 75 * 60 * 1000);
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: iso(start),
      endDateTime: iso(end),
      capacity: 18,
      bookedCount: 0,
      location: "Studio B",
    });
    sessions.push(s);
  }
  await CourseModel.update(course._id, {
    sessionIds: sessions.map((s) => s._id),
  });
  return { course, sessions };
}

async function createAdvancedYoga(instructorId) {
  const course = await CourseModel.create({
    title: "Advanced Ashtanga Intensive",
    level: "advanced",
    type: "WEEKLY_BLOCK",
    allowDropIn: false,
    startDate: "2026-03-02",
    endDate: "2026-05-18",
    instructorId,
    sessionIds: [],
    description:
      "A demanding 12-week programme for experienced practitioners. Focus on primary and intermediate Ashtanga series with individual adjustments.",
    price: 200,
    location: "Main Studio, 42 Harmony Lane, Glasgow",
  });

  const first = new Date("2026-03-02T07:00:00");
  const sessions = [];
  for (let i = 0; i < 12; i++) {
    const start = new Date(first.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: iso(start),
      endDateTime: iso(end),
      capacity: 12,
      bookedCount: 0,
      location: "Main Studio",
    });
    sessions.push(s);
  }
  await CourseModel.update(course._id, {
    sessionIds: sessions.map((s) => s._id),
  });
  return { course, sessions };
}

async function createBeginnerYoga(instructorId) {
  const course = await CourseModel.create({
    title: "Gentle Yoga for Beginners",
    level: "beginner",
    type: "WEEKLY_BLOCK",
    allowDropIn: true,
    startDate: "2026-02-05",
    endDate: "2026-04-23",
    instructorId,
    sessionIds: [],
    description:
      "A welcoming 12-week course for complete beginners. Learn foundational poses, breathing techniques, and simple meditation in a supportive environment.",
    price: 100,
    location: "Community Room, 42 Harmony Lane, Glasgow",
  });

  const first = new Date("2026-02-05T10:00:00");
  const sessions = [];
  for (let i = 0; i < 12; i++) {
    const start = new Date(first.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: iso(start),
      endDateTime: iso(end),
      capacity: 25,
      bookedCount: 0,
      location: "Community Room",
    });
    sessions.push(s);
  }
  await CourseModel.update(course._id, {
    sessionIds: sessions.map((s) => s._id),
  });
  return { course, sessions };
}

async function createSpringRetreat(instructorId) {
  const course = await CourseModel.create({
    title: "Spring Renewal Retreat",
    level: "intermediate",
    type: "WEEKEND_WORKSHOP",
    allowDropIn: false,
    startDate: "2026-04-25",
    endDate: "2026-04-26",
    instructorId,
    sessionIds: [],
    description:
      "A restorative weekend combining yin yoga, nature walks, and journaling. Reconnect with yourself as the seasons change.",
    price: 160,
    location: "Retreat Garden, 42 Harmony Lane, Glasgow",
  });

  const base = new Date("2026-04-25T09:00:00");
  const sessions = [];
  const schedule = [0, 3, 6, 24, 27];
  for (const offset of schedule) {
    const start = new Date(base.getTime() + offset * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: iso(start),
      endDateTime: iso(end),
      capacity: 15,
      bookedCount: 0,
      location: "Retreat Garden",
    });
    sessions.push(s);
  }
  await CourseModel.update(course._id, {
    sessionIds: sessions.map((s) => s._id),
  });
  return { course, sessions };
}

async function verifyAndReport() {
  const [users, courses, sessions, bookings] = await Promise.all([
    usersDb.count({}),
    coursesDb.count({}),
    sessionsDb.count({}),
    bookingsDb.count({}),
  ]);
  console.log("--- Verification ---");
  console.log("Users   :", users);
  console.log("Courses :", courses);
  console.log("Sessions:", sessions);
  console.log("Bookings:", bookings);
  if (courses === 0 || sessions === 0) {
    throw new Error("Seed finished but no courses/sessions were created.");
  }
}

async function run() {
  console.log("Initializing DB...");
  await initDb();

  console.log("Wiping existing data...");
  await wipeAll();

  console.log("Creating organiser account...");
  const organiser = await createOrganiser();

  console.log("Creating demo student...");
  await createDemoStudent();

  console.log("Creating courses...");
  const w = await createWeekendWorkshop(organiser._id);
  const v = await createWeeklyBlock(organiser._id);
  const adv = await createAdvancedYoga(organiser._id);
  const beg = await createBeginnerYoga(organiser._id);
  const ret = await createSpringRetreat(organiser._id);

  await verifyAndReport();

  console.log("\nSeed complete.");
  console.log("---");
  console.log("Organiser login: admin@yoga.local / admin123");
  console.log("Student login:   fiona@student.local / student123");
  console.log("---");
  console.log(
    "Courses created:",
    [w, v, adv, beg, ret].map((c) => c.course.title).join(", ")
  );
}

// Export seed function for auto-seeding on serverless cold starts
export async function seedDatabase() {
  await wipeAll();
  const organiser = await createOrganiser();
  await createDemoStudent();
  await createWeekendWorkshop(organiser._id);
  await createWeeklyBlock(organiser._id);
  await createAdvancedYoga(organiser._id);
  await createBeginnerYoga(organiser._id);
  await createSpringRetreat(organiser._id);
  console.log("Auto-seed complete.");
}

// Only run when executed directly (npm run seed)
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  try {
    await run();
  } catch (err) {
    console.error("Seed failed:", err?.stack || err);
    process.exit(1);
  }
}
