import { initiatePayment, handleMpesaCallback } from '../services/paymentService.js'
import { sendSuccess } from '../utils/sendResponse.js'
import createError from '../utils/createError.js'

// POST /api/payments/pay
export const pay = async (req, res, next) => {
  try {
    const { orderId, phone } = req.body

    if (!orderId || !phone) {
      throw createError('Order ID and phone number are required', 400)
    }

    const result = await initiatePayment(orderId, phone, req.user.id)
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

// POST /api/payments/callback
// Called by Safaricom automatically after payment
export const mpesaCallback = async (req, res, next) => {
  try {
    await handleMpesaCallback(req.body)

    // Always respond 200 to Safaricom — even if something goes wrong
    res.status(200).json({
      ResultCode: 0,
      ResultDesc: 'Success'
    })
  } catch (err) {
    res.status(200).json({
      ResultCode: 0,
      ResultDesc: 'Success'
    })
  }
}