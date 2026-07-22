import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'
import { stkPush } from './mpesaService.js'
import { io } from '../server.js'

// ================================
// INITIATE PAYMENT
// ================================
export const initiatePayment = async (orderId, phone, userId) => {

  const order = await prisma.order.findUnique({
    where: { id: Number(orderId) }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  if (order.customerId !== userId) {
    throw createError('You are not authorized to pay for this order', 403)
  }

  if (order.status !== 'PENDING') {
    throw createError('This order has already been processed', 400)
  }

  const existingPayment = await prisma.payment.findUnique({
    where: { orderId: Number(orderId) }
  })

  if (existingPayment && existingPayment.status === 'COMPLETED') {
    throw createError('This order has already been paid', 400)
  }

  const mpesaResponse = await stkPush(phone, order.totalAmount, orderId)

  await prisma.payment.create({
    data: {
      orderId: Number(orderId),
      amount: order.totalAmount,
      phone,
      status: 'PENDING'
    }
  })

  await prisma.order.update({
    where: { id: Number(orderId) },
    data: { checkoutRequestId: mpesaResponse.CheckoutRequestID }
  })

  return {
    message: 'STK push sent. Please enter your Mpesa PIN on your phone.',
    checkoutRequestId: mpesaResponse.CheckoutRequestID
  }
}

// ================================
// HANDLE MPESA CALLBACK
// ================================
export const handleMpesaCallback = async (body) => {

  const { stkCallback } = body.Body
  const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = stkCallback

  const order = await prisma.order.findFirst({
    where: { checkoutRequestId: CheckoutRequestID }
  })

  if (!order) {
    console.log('Order not found for callback:', CheckoutRequestID)
    return
  }

  const payment = await prisma.payment.findUnique({
    where: { orderId: order.id }
  })

  if (!payment) {
    console.log('Payment not found for order:', order.id)
    return
  }

  if (ResultCode === 0) {
    const items = CallbackMetadata.Item
    const mpesaCode = items.find(i => i.Name === 'MpesaReceiptNumber')?.Value
    const amount = items.find(i => i.Name === 'Amount')?.Value

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'COMPLETED', mpesaCode: mpesaCode || null }
    })

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'CONFIRMED', mpesaCode: mpesaCode || null }
    })

    // Notify customer — payment went through successfully
    // They see this instantly on their screen without refreshing
    io.to(`user_${order.customerId}`).emit('payment_confirmed', {
      message: `Payment confirmed! Your order #${order.id} is being processed.`,
      mpesaCode,
      orderId: order.id
    })

    // Notify restaurant owner — new paid order ready for them
    // They see this popup instantly on their dashboard
    io.to(`restaurant_${order.restaurantId}`).emit('new_order', {
      message: `Payment received! New order #${order.id} — Ksh ${order.totalAmount}`,
      orderId: order.id
    })

    console.log(`✅ Payment confirmed — Mpesa code: ${mpesaCode}, Amount: Ksh ${amount}`)

  } else {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED' }
    })

    // Notify customer their payment failed
    io.to(`user_${order.customerId}`).emit('payment_failed', {
      message: `Payment failed for order #${order.id}. Please try again.`,
      orderId: order.id
    })

    console.log(`❌ Payment failed — ${ResultDesc}`)
  }
}