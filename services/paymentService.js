import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'
import { stkPush } from './mpesaService.js'

// Initiate payment
export const initiatePayment = async (orderId, phone, userId) => {

  // Find the order
  const order = await prisma.order.findUnique({
    where: { id: Number(orderId) }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  // Check order belongs to this customer
  if (order.customerId !== userId) {
    throw createError('You are not authorized to pay for this order', 403)
  }

  // Check order is still pending
  if (order.status !== 'PENDING') {
    throw createError('This order has already been processed', 400)
  }

  // Check payment doesn't already exist
  const existingPayment = await prisma.payment.findUnique({
    where: { orderId: Number(orderId) }
  })

  if (existingPayment && existingPayment.status === 'COMPLETED') {
    throw createError('This order has already been paid', 400)
  }

  // Send STK push
  const mpesaResponse = await stkPush(phone, order.totalAmount, orderId)

  // Save payment record
  await prisma.payment.create({
    data: {
      orderId: Number(orderId),
      amount: order.totalAmount,
      phone,
      status: 'PENDING'
    }
  })

  // Save checkoutRequestId on order
  await prisma.order.update({
    where: { id: Number(orderId) },
    data: {
      checkoutRequestId: mpesaResponse.CheckoutRequestID
    }
  })

  return {
    message: 'STK push sent. Please enter your Mpesa PIN on your phone.',
    checkoutRequestId: mpesaResponse.CheckoutRequestID
  }
}

// Handle Mpesa callback from Safaricom
export const handleMpesaCallback = async (body) => {

  const { stkCallback } = body.Body
  const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = stkCallback

  // Find order using checkoutRequestId
  const order = await prisma.order.findFirst({
    where: { checkoutRequestId: CheckoutRequestID }
  })

  if (!order) {
    console.log('Order not found for callback:', CheckoutRequestID)
    return
  }

  // Find payment
  const payment = await prisma.payment.findUnique({
    where: { orderId: order.id }
  })

  if (!payment) {
    console.log('Payment not found for order:', order.id)
    return
  }

  if (ResultCode === 0) {
    // Payment successful
    const items = CallbackMetadata.Item
    const mpesaCode = items.find(i => i.Name === 'MpesaReceiptNumber')?.Value
    const amount = items.find(i => i.Name === 'Amount')?.Value

    // Update payment
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'COMPLETED',
        mpesaCode: mpesaCode || null
      }
    })

    // Update order
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CONFIRMED',
        mpesaCode: mpesaCode || null
      }
    })

    console.log(`✅ Payment confirmed — Mpesa code: ${mpesaCode}, Amount: Ksh ${amount}`)

  } else {
    // Payment failed
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED' }
    })

    console.log(`❌ Payment failed — ${ResultDesc}`)
  }
}