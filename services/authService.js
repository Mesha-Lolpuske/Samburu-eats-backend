import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'

// ================================
// REGISTER
// ================================
export const registerUser = async ({ name, email, password, phone, role }) => {

  // 1. Check all required fields are provided
  if (!name || !email || !password) {
    throw createError('Name, email and password are required', 400)
  }

  // 2. Check if email already exists in database
  const existingUser = await prisma.user.findUnique({
    where: { email }
  })

  if (existingUser) {
    throw createError('Email already registered. Please login.', 400)
  }

  // 3. Hash the password
  // bcrypt.hash(password, 10) — 10 is the salt rounds
  // more rounds = more secure but slower
  // 10 is the industry standard
  const hashedPassword = await bcrypt.hash(password, 10)

  // 4. Save user to database
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword, // never save plain password
      phone: phone || null,
      role: role || 'CUSTOMER'
    }
  })

  // 5. Remove password before returning
  // We never send password back to client even if hashed
  const { password: _, ...userWithoutPassword } = user

  return userWithoutPassword
}

// ================================
// LOGIN
// ================================
export const loginUser = async ({ email, password }) => {

  // 1. Check required fields
  if (!email || !password) {
    throw createError('Email and password are required', 400)
  }

  // 2. Find user by email
  const user = await prisma.user.findUnique({
    where: { email }
  })

  // 3. If no user found — don't say "email not found"
  // Always say "invalid email or password" — security best practice
  // You don't want to tell hackers which emails exist in your system
  if (!user) {
    throw createError('Invalid email or password', 401)
  }

  // 4. Compare the plain password with the hashed password in DB
  // bcrypt.compare() does the comparison securely
  const isPasswordCorrect = await bcrypt.compare(password, user.password)

  if (!isPasswordCorrect) {
    throw createError('Invalid email or password', 401)
  }

  // 5. Generate JWT token
  // jwt.sign(payload, secret, options)
  // payload — data encoded inside the token
  // secret — your secret key from .env — used to verify token later
  // expiresIn — token expires after 7 days
  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

  // 6. Remove password before returning
  const { password: _, ...userWithoutPassword } = user

  return {
    token,
    user: userWithoutPassword
  }
}

// ================================
// GET CURRENT USER
// ================================
export const getCurrentUser = async (userId) => {

  // Find user by id
  // select: false on password means it won't be returned
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true
      // password deliberately excluded
    }
  })

  if (!user) {
    throw createError('User not found', 404)
  }

  return user
}

// ================================
// LOGOUT
// ================================
export const logoutUser = () => {
  // JWT logout is handled on the frontend by deleting the token
  // Server just confirms the logout
  return { message: 'Logged out successfully' }
}