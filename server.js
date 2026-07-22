import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { Server } from 'socket.io'
import notFound from './middleware/notFound.js'
import errorHandler from './middleware/errorHandler.js'
import authRouter from './routes/auth.js'
import restaurantRouter from './routes/restaurants.js'
import menuRouter from './routes/menu.js'
import orderRouter from './routes/orders.js'
import paymentRouter from './routes/payments.js'

dotenv.config()

const app = express()

// We create an HTTP server manually instead of using app.listen()
// This is because Socket.io needs access to the raw HTTP server
// app.listen() creates one internally but doesn't expose it
// createServer(app) creates it and gives us the reference we need
const httpServer = createServer(app)

// Attach Socket.io to the HTTP server
// cors: { origin: '*' } allows any frontend to connect
// In production you'd restrict this to your actual frontend URL
const io = new Server(httpServer, {
  cors: { origin: '*' }
})

// Middleware
app.use(cors())
app.use(express.json())
app.use('/uploads', express.static('uploads'))

// Routes
app.use('/api/auth', authRouter)
app.use('/api/restaurants', restaurantRouter)
app.use('/api/menu', menuRouter)
app.use('/api/orders', orderRouter)
app.use('/api/payments', paymentRouter)

// Test route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Samburu Eats API is running 🍽️'
  })
})

// ================================
// SOCKET.IO — REAL TIME LOGIC
// ================================

io.on('connection', (socket) => {
  // This fires every time a new client connects
  // Each client gets a unique socket.id automatically
  console.log(`User connected: ${socket.id}`)

  // EVENT: join
  // Frontend emits this after login
  // The user joins a personal room named "user_1", "user_2" etc
  // This is how we send events to a specific user later
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`)
    console.log(`User ${userId} joined room: user_${userId}`)
  })

  // EVENT: join_restaurant
  // Restaurant owner emits this when they open their dashboard
  // They join a room named "restaurant_1", "restaurant_2" etc
  // When a new order comes in we emit to this room
  socket.on('join_restaurant', (restaurantId) => {
    socket.join(`restaurant_${restaurantId}`)
    console.log(`Joined restaurant room: restaurant_${restaurantId}`)
  })

  // EVENT: disconnect
  // Fires automatically when a client closes the browser or loses connection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`)
  })
})

// 404 and error handler — always last
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 3000

// We listen on httpServer — not app
// This is because Socket.io is attached to httpServer
// If we used app.listen() Socket.io wouldn't work
httpServer.listen(PORT, () => {
  console.log(`🚀 Samburu Eats server running on port ${PORT}`)
})

// Export io so other files can emit events
// Without this export — orderService and paymentService
// can't access the Socket.io instance
export { io }