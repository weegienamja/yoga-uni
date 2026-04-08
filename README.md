# Yoga & Mindfulness Studio - Booking System

A full-stack booking web application for a Yoga & Mindfulness Studio, built with Node.js, Express, and Mustache templates. Users can browse courses, book sessions, and manage their bookings. Organisers can manage courses, sessions, class lists, and users through an admin panel.

## Prerequisites

- **Node.js** 18+ (tested on Node 20/22)
- **npm** (included with Node.js)

## Installation & Running

```bash
# 1. Clone the repository
git clone https://github.com/weegienamja/yoga-uni.git
cd yoga-uni

# 2. Install dependencies
npm install

# 3. Seed the database with sample data
npm run seed

# 4. Start the server
npm start
```

The application will start on **http://localhost:3000**.

### Demo Accounts

| Role      | Email                  | Password    |
|-----------|------------------------|-------------|
| Organiser | admin@yoga.local       | admin123    |
| Student   | fiona@student.local    | student123  |

## Features Implemented

### Public (no login required)
- Home page with upcoming courses overview
- About page with studio information, class descriptions, and location
- Browse all courses with filtering (level, type, drop-in) and text search
- View individual course details including session timetable with capacity info
- Pagination on courses listing

### Registered Users (student role)
- User registration with email validation
- Login / logout with session-based authentication
- Book a full course (reserves all sessions)
- Book individual drop-in sessions (where permitted by the course)
- View personal bookings with status badges (Confirmed / Waitlisted / Cancelled)
- Cancel bookings (automatically frees session capacity)

### Organisers (admin role)
- Admin dashboard with course and user counts
- Full CRUD for courses (create, read, update, delete)
- Full CRUD for sessions within each course (create, edit, delete)
- Generate class lists showing participants per session
- User management: add new organisers, remove users
- Self-deletion prevention (cannot remove your own organiser account)

### Technical
- Role-based access control (student vs organiser) with middleware guards
- Server-side input validation and sanitisation (express-validator)
- Password hashing with bcrypt (10 salt rounds)
- Session-based authentication (express-session)
- Responsive UI with Soft UI design system (Lora/Raleway typography)
- Accessible: focus-visible states, prefers-reduced-motion, semantic HTML
- NeDB file-based database (no external database server required)
- 29 automated tests across 5 test suites (Jest + Supertest)

## Project Structure

```
index.js                  # Express app entry point
controllers/
  authController.js       # Registration, login, logout
  adminController.js      # Organiser CRUD operations
  bookingController.js    # Booking API controller
  coursesListController.js # Course listing with filters
  viewsController.js      # SSR page rendering
helpers/
  formatLabels.js         # Display-friendly labels for enums
middlewares/
  auth.js                 # attachUser, requireAuth, requireOrganiser
  demoUser.js             # Original demo middleware (unused)
models/
  _db.js                  # NeDB database initialisation
  bookingModel.js         # Booking data access
  courseModel.js           # Course data access
  sessionModel.js         # Session data access
  userModel.js            # User data access
routes/
  admin.js                # /admin/* routes (organiser only)
  auth.js                 # /auth/* routes (register, login, logout)
  bookings.js             # /api/bookings API routes
  courses.js              # /api/courses API routes
  sessions.js             # /api/sessions API routes
  views.js                # SSR page routes
services/
  bookingService.js       # Booking business logic
views/                    # Mustache templates
  partials/               # Shared header, footer, head
  admin/                  # Admin panel templates
public/
  styles.css              # Stylesheet
seed/
  seed.js                 # Database seeder
tests/                    # Jest test suites
db/                       # NeDB data files (auto-created)
```

## Available Scripts

| Command        | Description                                  |
|----------------|----------------------------------------------|
| `npm start`    | Start the production server                  |
| `npm run dev`  | Start with nodemon (auto-restart on changes) |
| `npm run seed` | Seed the database with sample data           |
| `npm test`     | Run all test suites                          |
| `npm run lint` | Run ESLint checks                            |
| `npm run audit:check` | Run npm security audit                |

## Tech Stack

- **Runtime:** Node.js with ES modules
- **Framework:** Express 4
- **Templating:** Mustache (mustache-express)
- **Database:** NeDB-promises (file-based, no setup required)
- **Auth:** bcrypt + express-session
- **Validation:** express-validator
- **Testing:** Jest + Supertest
- **Linting:** ESLint with security plugin
- **Styling:** Custom CSS (Soft UI Evolution design system)

## Deployment

The project includes configuration files for two hosting platforms:

- **Render** - see [render.yaml](render.yaml)
- **Vercel** - see [vercel.json](vercel.json)
