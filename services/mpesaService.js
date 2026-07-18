import axios from 'axios'
import createError from '../utils/createError.js'

// Get access token from Safaricom
export const getAccessToken = async () => {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64')

  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${auth}`
      }
    }
  )

  return response.data.access_token
}

// Generate password for STK push
export const generatePassword = () => {
  const timestamp = new Date()
    .toISOString()
    .replace(/[^0-9]/g, '')
    .slice(0, 14)

  const password = Buffer.from(
    `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
  ).toString('base64')

  return { password, timestamp }
}

// Send STK push to customer phone
export const stkPush = async (phone, amount, orderId) => {
  const token = await getAccessToken()
  const { password, timestamp } = generatePassword()

  // Format phone — 0712345678 → 254712345678
  const formattedPhone = `254${phone.slice(1)}`

  try {
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.ceil(amount),
        PartyA: formattedPhone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: formattedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: `Order-${orderId}`,
        TransactionDesc: 'Samburu Eats Payment'
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    return response.data

  } catch (err) {
    throw createError(
      err.response?.data?.errorMessage || 'Mpesa payment failed',
      400
    )
  }
}