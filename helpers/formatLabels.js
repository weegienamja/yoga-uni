// helpers/formatLabels.js
const TYPE_LABELS = {
  WEEKLY_BLOCK: "Weekly Block",
  WEEKEND_WORKSHOP: "Weekend Workshop",
};

const LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

const STATUS_LABELS = {
  CONFIRMED: "Confirmed",
  WAITLISTED: "Waitlisted",
  CANCELLED: "Cancelled",
};

const STATUS_CLASS = {
  CONFIRMED: "confirmed",
  WAITLISTED: "waitlisted",
  CANCELLED: "cancelled",
};

export const fmtType = (t) => TYPE_LABELS[t] || t;
export const fmtLevel = (l) => LEVEL_LABELS[l] || l;
export const fmtStatus = (s) => STATUS_LABELS[s] || s;
export const fmtStatusClass = (s) => STATUS_CLASS[s] || "cancelled";
