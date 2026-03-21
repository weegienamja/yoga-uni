// routes/auth.js
import { Router } from 'express';
import {
  registerPage,
  registerUser,
  registerRules,
  loginPage,
  loginUser,
  loginRules,
  logoutUser,
} from '../controllers/authController.js';

const router = Router();

router.get('/register', registerPage);
router.post('/register', registerRules, registerUser);
router.get('/login', loginPage);
router.post('/login', loginRules, loginUser);
router.post('/logout', logoutUser);

export default router;
