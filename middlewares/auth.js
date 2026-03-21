// middlewares/auth.js
import { UserModel } from '../models/userModel.js';

// Attach user to req from session (replaces demoUser middleware)
export const attachUser = async (req, res, next) => {
  try {
    if (req.session && req.session.userId) {
      const user = await UserModel.findById(req.session.userId);
      if (user) {
        req.user = user;
        res.locals.user = user;
        res.locals.isLoggedIn = true;
        res.locals.isOrganiser = user.role === 'organiser';
        res.locals.isStudent = user.role === 'student';
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};

// Require authenticated user
export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.redirect('/auth/login');
  }
  next();
};

// Require organiser role
export const requireOrganiser = (req, res, next) => {
  if (!req.user) {
    return res.redirect('/auth/login');
  }
  if (req.user.role !== 'organiser') {
    return res.status(403).render('error', {
      title: 'Forbidden',
      message: 'You do not have permission to access this page.',
    });
  }
  next();
};
