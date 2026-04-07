// routes/courses.js
import { Router } from "express";
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import { requireOrganiser } from "../middlewares/auth.js";

const router = Router();

// List courses (public)
router.get("/", async (req, res) => {
  const courses = await CourseModel.list();
  res.json({ courses });
});

// Create course (organiser only)
router.post("/", requireOrganiser, async (req, res) => {
  const course = await CourseModel.create(req.body);
  res.status(201).json({ course });
});

// Get course + sessions (public)
router.get("/:id", async (req, res) => {
  const course = await CourseModel.findById(req.params.id);
  if (!course) return res.status(404).json({ error: "Course not found" });
  const sessions = await SessionModel.listByCourse(course._id);
  res.json({ course, sessions });
});

export default router;
