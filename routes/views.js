// routes/views.js
import { Router } from "express";
import {
  homePage,
  aboutPage,
  courseDetailPage,
  postBookCourse,
  postBookSession,
  bookingConfirmationPage,
  myBookingsPage,
  cancelMyBooking,
} from "../controllers/viewsController.js";

import { coursesListPage } from "../controllers/coursesListController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/", homePage);
router.get("/about", aboutPage);
router.get("/courses", coursesListPage);
router.get("/courses/:id", courseDetailPage);
router.post("/courses/:id/book", requireAuth, postBookCourse);
router.post("/sessions/:id/book", requireAuth, postBookSession);
router.get("/bookings/:bookingId", bookingConfirmationPage);
router.get("/my-bookings", requireAuth, myBookingsPage);
router.post("/my-bookings/:bookingId/cancel", requireAuth, cancelMyBooking);

export default router;
