import createError from '../utils/createError.js'

// Check if user is a restaurant owner
export const isRestaurantOwner = (req, res, next) => {
  if (req.user.role !== 'RESTAURANT_OWNER' && req.user.role !== 'ADMIN') {
    return next(createError('Only restaurant owners can perform this action', 403))
  }
  next()
}

// Check if user is an admin
export const isAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return next(createError('Only admins can perform this action', 403))
  }
  next()
}