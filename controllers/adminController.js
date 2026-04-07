// controllers/adminController.js
import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import { BookingModel } from '../models/bookingModel.js';
import { UserModel } from '../models/userModel.js';
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { fmtType, fmtLevel } from '../helpers/formatLabels.js';

const SALT_ROUNDS = 10;

// --- Date formatting helpers ---
const fmtDateOnly = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '';

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

// --- COURSES ---

export const adminDashboard = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const users = await UserModel.listAll();
    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      courseCount: courses.length,
      userCount: users.length,
      organisers: users.filter(u => u.role === 'organiser'),
    });
  } catch (err) { next(err); }
};

export const adminCoursesPage = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const enriched = await Promise.all(courses.map(async c => {
      const sessions = await SessionModel.listByCourse(c._id);
      return {
        ...c,
        id: c._id,
        level: fmtLevel(c.level),
        type: fmtType(c.type),
        startDateFmt: fmtDateOnly(c.startDate),
        endDateFmt: fmtDateOnly(c.endDate),
        sessionsCount: sessions.length,
      };
    }));
    res.render('admin/courses', { title: 'Manage Courses', courses: enriched });
  } catch (err) { next(err); }
};

export const newCoursePage = (req, res) => {
  res.render('admin/course_form', { title: 'Add New Course', course: {}, isEdit: false });
};

export const courseFormRules = [
  body('title').trim().notEmpty().withMessage('Title is required').escape(),
  body('level').isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
  body('type').isIn(['WEEKLY_BLOCK', 'WEEKEND_WORKSHOP']).withMessage('Invalid type'),
  body('startDate').notEmpty().withMessage('Start date is required'),
  body('endDate').notEmpty().withMessage('End date is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('location').trim().notEmpty().withMessage('Location is required').escape(),
  body('description').trim().notEmpty().withMessage('Description is required').escape(),
];

export const createCourse = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('admin/course_form', {
        title: 'Add New Course',
        course: req.body,
        isEdit: false,
        errors: errors.array().map(e => e.msg),
      });
    }
    const { title, level, type, startDate, endDate, description, price, location } = req.body;
    const allowDropIn = req.body.allowDropIn === 'on';
    await CourseModel.create({
      title, level, type, allowDropIn, startDate, endDate,
      instructorId: req.user._id,
      sessionIds: [],
      description,
      price: parseFloat(price),
      location,
    });
    res.redirect('/admin/courses');
  } catch (err) { next(err); }
};

export const editCoursePage = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.id);
    if (!course) return res.status(404).render('error', { title: 'Not found', message: 'Course not found' });
    res.render('admin/course_form', {
      title: 'Edit Course',
      course: {
        ...course,
        id: course._id,
        isBeginner: course.level === 'beginner',
        isIntermediate: course.level === 'intermediate',
        isAdvanced: course.level === 'advanced',
        isWeekly: course.type === 'WEEKLY_BLOCK',
        isWorkshop: course.type === 'WEEKEND_WORKSHOP',
      },
      isEdit: true,
    });
  } catch (err) { next(err); }
};

export const updateCourse = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('admin/course_form', {
        title: 'Edit Course',
        course: { ...req.body, id: req.params.id },
        isEdit: true,
        errors: errors.array().map(e => e.msg),
      });
    }
    const { title, level, type, startDate, endDate, description, price, location } = req.body;
    const allowDropIn = req.body.allowDropIn === 'on';
    await CourseModel.update(req.params.id, {
      title, level, type, allowDropIn, startDate, endDate, description,
      price: parseFloat(price),
      location,
    });
    res.redirect('/admin/courses');
  } catch (err) { next(err); }
};

export const deleteCourse = async (req, res, next) => {
  try {
    // Cancel all active bookings for this course
    const bookings = await BookingModel.listByCourse(req.params.id);
    for (const b of bookings) {
      await BookingModel.cancel(b._id);
    }
    await SessionModel.removeByCourse(req.params.id);
    await CourseModel.remove(req.params.id);
    res.redirect('/admin/courses');
  } catch (err) { next(err); }
};

// --- SESSIONS ---

export const courseSessionsPage = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not found', message: 'Course not found' });
    const sessions = await SessionModel.listByCourse(req.params.courseId);
    const rows = sessions.map(s => ({
      ...s,
      id: s._id,
      startFmt: fmtDate(s.startDateTime),
      endFmt: fmtDate(s.endDateTime),
      booked: s.bookedCount ?? 0,
      remaining: Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0)),
    }));
    res.render('admin/sessions', {
      title: `Sessions: ${course.title}`,
      course: { ...course, id: course._id },
      sessions: rows,
    });
  } catch (err) { next(err); }
};

export const sessionFormRules = [
  body('startDateTime').notEmpty().withMessage('Start date/time is required'),
  body('endDateTime').notEmpty().withMessage('End date/time is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('location').optional().trim().escape(),
];

export const newSessionPage = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not found', message: 'Course not found' });
    res.render('admin/session_form', {
      title: 'Add Session',
      course: { ...course, id: course._id },
      session: {},
      isEdit: false,
    });
  } catch (err) { next(err); }
};

export const createSession = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not found', message: 'Course not found' });
    if (!errors.isEmpty()) {
      return res.status(400).render('admin/session_form', {
        title: 'Add Session',
        course: { ...course, id: course._id },
        session: req.body,
        isEdit: false,
        errors: errors.array().map(e => e.msg),
      });
    }
    const { startDateTime, endDateTime, capacity, location } = req.body;
    const s = await SessionModel.create({
      courseId: course._id,
      startDateTime: new Date(startDateTime).toISOString(),
      endDateTime: new Date(endDateTime).toISOString(),
      capacity: parseInt(capacity, 10),
      bookedCount: 0,
      location: location || course.location,
    });
    // Add session ID to course
    const currentIds = course.sessionIds || [];
    await CourseModel.update(course._id, { sessionIds: [...currentIds, s._id] });
    res.redirect(`/admin/courses/${course._id}/sessions`);
  } catch (err) { next(err); }
};

export const editSessionPage = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not found', message: 'Session not found' });
    const course = await CourseModel.findById(session.courseId);
    // Format datetime for HTML datetime-local input
    const fmtForInput = (iso) => iso ? new Date(iso).toISOString().slice(0, 16) : '';
    res.render('admin/session_form', {
      title: 'Edit Session',
      course: { ...course, id: course._id },
      session: { ...session, id: session._id, startDateTime: fmtForInput(session.startDateTime), endDateTime: fmtForInput(session.endDateTime) },
      isEdit: true,
    });
  } catch (err) { next(err); }
};

export const updateSession = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not found', message: 'Session not found' });
    if (!errors.isEmpty()) {
      const course = await CourseModel.findById(session.courseId);
      return res.status(400).render('admin/session_form', {
        title: 'Edit Session',
        course: { ...course, id: course._id },
        session: { ...req.body, id: session._id },
        isEdit: true,
        errors: errors.array().map(e => e.msg),
      });
    }
    const { startDateTime, endDateTime, capacity, location } = req.body;
    await SessionModel.update(req.params.sessionId, {
      startDateTime: new Date(startDateTime).toISOString(),
      endDateTime: new Date(endDateTime).toISOString(),
      capacity: parseInt(capacity, 10),
      location: location || undefined,
    });
    res.redirect(`/admin/courses/${session.courseId}/sessions`);
  } catch (err) { next(err); }
};

export const deleteSession = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not found', message: 'Session not found' });
    const courseId = session.courseId;
    await SessionModel.remove(req.params.sessionId);
    // Remove from course's sessionIds
    const course = await CourseModel.findById(courseId);
    if (course) {
      const updated = (course.sessionIds || []).filter(id => id !== req.params.sessionId);
      await CourseModel.update(courseId, { sessionIds: updated });
    }
    res.redirect(`/admin/courses/${courseId}/sessions`);
  } catch (err) { next(err); }
};

// --- CLASS LIST ---

export const classListPage = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not found', message: 'Session not found' });
    const course = await CourseModel.findById(session.courseId);

    // Find all non-cancelled bookings that include this session
    const allBookings = await BookingModel.listByCourse(session.courseId);
    const relevantBookings = allBookings.filter(b =>
      b.sessionIds && b.sessionIds.includes(session._id) && b.status !== 'CANCELLED'
    );

    const participants = await Promise.all(
      relevantBookings.map(async (b, i) => {
        const user = await UserModel.findById(b.userId);
        return {
          rowNum: i + 1,
          name: user ? user.name : 'Unknown',
          email: user ? user.email : 'Unknown',
          bookingType: b.type,
          status: b.status,
          statusClass: b.status === 'CONFIRMED' ? 'confirmed' : b.status === 'WAITLISTED' ? 'waitlisted' : 'cancelled',
        };
      })
    );

    res.render('admin/class_list', {
      title: `Class List`,
      course: { ...course, id: course._id, title: course.title },
      session: {
        id: session._id,
        startFmt: fmtDate(session.startDateTime),
        endFmt: fmtDate(session.endDateTime),
        capacity: session.capacity,
        booked: session.bookedCount ?? 0,
      },
      participants,
      hasParticipants: participants.length > 0,
    });
  } catch (err) { next(err); }
};

// --- USER MANAGEMENT ---

export const usersPage = async (req, res, next) => {
  try {
    const users = await UserModel.listAll();
    const mapped = users.map(u => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      isOrganiser: u.role === 'organiser',
    }));
    res.render('admin/users', { title: 'Manage Users', users: mapped });
  } catch (err) { next(err); }
};

export const addOrganiserRules = [
  body('name').trim().notEmpty().withMessage('Name is required').escape(),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

export const addOrganiser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const users = await UserModel.listAll();
      return res.status(400).render('admin/users', {
        title: 'Manage Users',
        users: users.map(u => ({ id: u._id, name: u.name, email: u.email, role: u.role, isOrganiser: u.role === 'organiser' })),
        errors: errors.array().map(e => e.msg),
        form: { name: req.body.name, email: req.body.email },
      });
    }
    const { name, email, password } = req.body;
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      const users = await UserModel.listAll();
      return res.status(400).render('admin/users', {
        title: 'Manage Users',
        users: users.map(u => ({ id: u._id, name: u.name, email: u.email, role: u.role, isOrganiser: u.role === 'organiser' })),
        errors: ['An account with that email already exists'],
        form: { name, email },
      });
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await UserModel.create({ name, email, passwordHash, role: 'organiser' });
    res.redirect('/admin/users');
  } catch (err) { next(err); }
};

export const deleteUser = async (req, res, next) => {
  try {
    // Prevent deleting yourself
    if (req.params.id === req.user._id) {
      return res.status(400).render('error', {
        title: 'Error',
        message: 'You cannot delete your own account.',
      });
    }
    await UserModel.remove(req.params.id);
    res.redirect('/admin/users');
  } catch (err) { next(err); }
};
