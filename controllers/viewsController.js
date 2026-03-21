// controllers/viewsController.js
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import {
  bookCourseForUser,
  bookSessionForUser,
} from "../services/bookingService.js";
import { BookingModel } from "../models/bookingModel.js";
import { fmtType, fmtLevel, fmtStatus } from "../helpers/formatLabels.js";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const fmtDateOnly = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

export const homePage = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const cards = await Promise.all(
      courses.map(async (c) => {
        const sessions = await SessionModel.listByCourse(c._id);
        const nextSession = sessions[0];
        return {
          id: c._id,
          title: c.title,
          level: fmtLevel(c.level),
          type: fmtType(c.type),
          allowDropIn: c.allowDropIn,
          startDate: c.startDate ? fmtDateOnly(c.startDate) : "",
          endDate: c.endDate ? fmtDateOnly(c.endDate) : "",
          nextSession: nextSession ? fmtDate(nextSession.startDateTime) : "TBA",
          sessionsCount: sessions.length,
          description: c.description,
          price: c.price,
          location: c.location,
        };
      })
    );
    res.render("home", { title: "Home", courses: cards });
  } catch (err) {
    next(err);
  }
};

export const aboutPage = (req, res) => {
  res.render("about", { title: "About" });
};

export const courseDetailPage = async (req, res, next) => {
  try {
    const courseId = req.params.id;
    const course = await CourseModel.findById(courseId);
    if (!course)
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Course not found" });

    const sessions = await SessionModel.listByCourse(courseId);
    const rows = sessions.map((s) => ({
      id: s._id,
      start: fmtDate(s.startDateTime),
      end: fmtDate(s.endDateTime),
      capacity: s.capacity,
      booked: s.bookedCount ?? 0,
      remaining: Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0)),
    }));

    res.render("course", {
      title: course.title,
      course: {
        id: course._id,
        title: course.title,
        level: fmtLevel(course.level),
        type: fmtType(course.type),
        allowDropIn: course.allowDropIn,
        startDate: course.startDate ? fmtDateOnly(course.startDate) : "",
        endDate: course.endDate ? fmtDateOnly(course.endDate) : "",
        description: course.description,
        price: course.price,
        location: course.location,
      },
      sessions: rows,
    });
  } catch (err) {
    next(err);
  }
};

export const postBookCourse = async (req, res, next) => {
  try {
    if (!req.user) return res.redirect("/auth/login");
    const courseId = req.params.id;
    const booking = await bookCourseForUser(req.user._id, courseId);
    res.redirect(`/bookings/${booking._id}?status=${booking.status}`);
  } catch (err) {
    res
      .status(400)
      .render("error", { title: "Booking failed", message: err.message });
  }
};

export const postBookSession = async (req, res, next) => {
  try {
    if (!req.user) return res.redirect("/auth/login");
    const sessionId = req.params.id;
    const booking = await bookSessionForUser(req.user._id, sessionId);
    res.redirect(`/bookings/${booking._id}?status=${booking.status}`);
  } catch (err) {
    const message =
      err.code === "DROPIN_NOT_ALLOWED"
        ? "Drop-ins are not allowed for this course."
        : err.message;
    res.status(400).render("error", { title: "Booking failed", message });
  }
};

export const bookingConfirmationPage = async (req, res, next) => {
  try {
    const bookingId = req.params.bookingId;
    const booking = await BookingModel.findById(bookingId);
    if (!booking)
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Booking not found" });

    const status = req.query.status || booking.status;
    res.render("booking_confirmation", {
      title: "Booking Confirmation",
      booking: {
        id: booking._id,
        type: fmtType(booking.type),
        status: fmtStatus(status),
        statusClass: status === "CONFIRMED" ? "confirmed" : status === "WAITLISTED" ? "waitlisted" : "cancelled",
        isWaitlisted: status === "WAITLISTED",
        createdAt: booking.createdAt ? fmtDate(booking.createdAt) : "",
      },
    });
  } catch (err) {
    next(err);
  }
};

export const myBookingsPage = async (req, res, next) => {
  try {
    if (!req.user) return res.redirect("/auth/login");
    const bookings = await BookingModel.listByUser(req.user._id);
    const enriched = await Promise.all(
      bookings.map(async (b) => {
        const course = await CourseModel.findById(b.courseId);
        return {
          id: b._id,
          courseId: b.courseId,
          courseTitle: course ? course.title : "Unknown Course",
          type: fmtType(b.type),
          status: fmtStatus(b.status),
          statusClass: b.status === "CONFIRMED" ? "confirmed" : b.status === "WAITLISTED" ? "waitlisted" : "cancelled",
          canCancel: b.status !== "CANCELLED",
          createdAtFmt: b.createdAt ? fmtDate(b.createdAt) : "",
        };
      })
    );
    res.render("my_bookings", { title: "My Bookings", bookings: enriched });
  } catch (err) {
    next(err);
  }
};

export const cancelMyBooking = async (req, res, next) => {
  try {
    if (!req.user) return res.redirect("/auth/login");
    const bookingId = req.params.bookingId;
    const booking = await BookingModel.findById(bookingId);
    if (!booking || booking.userId !== req.user._id) {
      return res.status(404).render("error", { title: "Not found", message: "Booking not found" });
    }
    if (booking.status === "CONFIRMED") {
      for (const sid of booking.sessionIds) {
        await SessionModel.incrementBookedCount(sid, -1);
      }
    }
    await BookingModel.cancel(bookingId);
    res.redirect("/my-bookings");
  } catch (err) {
    next(err);
  }
};
