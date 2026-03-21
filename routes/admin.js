// routes/admin.js
import { Router } from 'express';
import { requireOrganiser } from '../middlewares/auth.js';
import {
  adminDashboard,
  adminCoursesPage,
  newCoursePage,
  createCourse,
  courseFormRules,
  editCoursePage,
  updateCourse,
  deleteCourse,
  courseSessionsPage,
  newSessionPage,
  createSession,
  sessionFormRules,
  editSessionPage,
  updateSession,
  deleteSession,
  classListPage,
  usersPage,
  addOrganiser,
  addOrganiserRules,
  deleteUser,
} from '../controllers/adminController.js';

const router = Router();

// All admin routes require organiser role
router.use(requireOrganiser);

// Dashboard
router.get('/', adminDashboard);

// Course management
router.get('/courses', adminCoursesPage);
router.get('/courses/new', newCoursePage);
router.post('/courses', courseFormRules, createCourse);
router.get('/courses/:id/edit', editCoursePage);
router.post('/courses/:id', courseFormRules, updateCourse);
router.post('/courses/:id/delete', deleteCourse);

// Session management
router.get('/courses/:courseId/sessions', courseSessionsPage);
router.get('/courses/:courseId/sessions/new', newSessionPage);
router.post('/courses/:courseId/sessions', sessionFormRules, createSession);
router.get('/sessions/:sessionId/edit', editSessionPage);
router.post('/sessions/:sessionId', sessionFormRules, updateSession);
router.post('/sessions/:sessionId/delete', deleteSession);

// Class list
router.get('/sessions/:sessionId/classlist', classListPage);

// User management
router.get('/users', usersPage);
router.post('/users/organiser', addOrganiserRules, addOrganiser);
router.post('/users/:id/delete', deleteUser);

export default router;
