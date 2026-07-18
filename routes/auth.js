import { Router } from 'express'
import {
  register,
  login,
  getMe,
  logout
} from '../controllers/authController.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = Router()

// Public routes — no token needed
router.post('/register', register)
router.post('/login', login)

// Protected routes — must be logged in
router.get('/me', authMiddleware, getMe)
router.post('/logout', authMiddleware, logout)

export default router