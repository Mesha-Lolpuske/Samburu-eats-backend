import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser
} from '../services/authService.js'
import { sendSuccess } from '../utils/sendResponse.js'

// ================================
// POST /api/auth/register
// ================================
export const register = async (req, res, next) => {
  try {
    // req.body contains everything the user sent
    const user = await registerUser(req.body)

    // 201 = Created — correct status for creating a new resource
    sendSuccess(res, user, 201)
  } catch (err) {
    // If anything goes wrong — pass to error handler
    next(err)
  }
}

// ================================
// POST /api/auth/login
// ================================
export const login = async (req, res, next) => {
  try {
    const { token, user } = await loginUser(req.body)
    sendSuccess(res, { token, user })
  } catch (err) {
    next(err)
  }
}

// ================================
// GET /api/auth/me
// ================================
export const getMe = async (req, res, next) => {
  try {
    // req.user.id comes from authMiddleware
    // authMiddleware decoded the token and attached the user to req
    const user = await getCurrentUser(req.user.id)
    sendSuccess(res, user)
  } catch (err) {
    next(err)
  }
}

// ================================
// POST /api/auth/logout
// ================================
export const logout = (req, res, next) => {
  try {
    const result = logoutUser()
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}