import jwt from 'jsonwebtoken'
import createError from '../utils/createError.js'

const authMiddleware = (req, res, next) => {

  // 1. Get the Authorization header
  // It looks like: "Bearer eyJhbGciOiJIUzI1NiIs..."
  const authHeader = req.headers.authorization

  // 2. Check if header exists and starts with "Bearer"
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(createError('No token provided. Please login.', 401))
  }

  // 3. Extract just the token part
  // "Bearer eyJhbG..." → split by space → ["Bearer", "eyJhbG..."] → take index 1
  const token = authHeader.split(' ')[1]

  try {
    // 4. Verify the token using your secret key
    // If token is fake or expired — jwt.verify throws an error
    // If valid — returns the decoded payload { id, email, role }
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // 5. Attach decoded user info to req
    // Now every route after this middleware can access req.user
    req.user = decoded

    // 6. Move to the next middleware or route
    next()

  } catch (err) {
    // Token is invalid or expired
    next(createError('Invalid or expired token. Please login again.', 401))
  }
}

export default authMiddleware