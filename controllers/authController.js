// controllers/authController.js
import bcrypt from 'bcrypt';
import { UserModel } from '../models/userModel.js';
import { body, validationResult } from 'express-validator';

const SALT_ROUNDS = 10;

// Validation rules
export const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').escape(),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((val, { req }) => {
    if (val !== req.body.password) throw new Error('Passwords do not match');
    return true;
  }),
];

export const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

// GET /auth/register
export const registerPage = (req, res) => {
  res.render('register', { title: 'Register' });
};

// POST /auth/register
export const registerUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('register', {
        title: 'Register',
        errors: errors.array().map(e => e.msg),
        form: { name: req.body.name, email: req.body.email },
      });
    }

    const { name, email, password } = req.body;

    // Check if email already registered
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(400).render('register', {
        title: 'Register',
        errors: ['An account with that email already exists'],
        form: { name, email },
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await UserModel.create({ name, email, passwordHash, role: 'student' });

    // Auto-login after registration
    const user = await UserModel.findByEmail(email);
    req.session.userId = user._id;

    res.redirect('/');
  } catch (err) {
    next(err);
  }
};

// GET /auth/login
export const loginPage = (req, res) => {
  res.render('login', { title: 'Login' });
};

// POST /auth/login
export const loginUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('login', {
        title: 'Login',
        errors: errors.array().map(e => e.msg),
        form: { email: req.body.email },
      });
    }

    const { email, password } = req.body;
    const user = await UserModel.findByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).render('login', {
        title: 'Login',
        errors: ['Invalid email or password'],
        form: { email },
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).render('login', {
        title: 'Login',
        errors: ['Invalid email or password'],
        form: { email },
      });
    }

    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    next(err);
  }
};

// POST /auth/logout
export const logoutUser = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
};
