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
const httpServer = createServer(app)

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

// Socket.io
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`)
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`)
  })
})

// 404 and error handler — always last
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 3000

httpServer.listen(PORT, () => {
  console.log(`🚀 Samburu Eats server running on port ${PORT}`)
})

export { io }