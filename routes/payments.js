import { Router } from 'express'
import { pay, mpesaCallback } from '../controllers/paymentController.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = Router()

// Customer initiates payment
router.post('/pay', authMiddleware, pay)

// Safaricom callback — no auth needed
router.post('/callback', mpesaCallback)

export default router