import { Router } from 'express'
import {
  place,
  getMy,
  getOne,
  updateStatus,
  cancel,
  getRestaurant
} from '../controllers/orderController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import { isRestaurantOwner } from '../middleware/roleMiddleware.js'

const router = Router()

// All order routes require login
router.post('/', authMiddleware, place)
router.get('/', authMiddleware, getMy)
router.get('/restaurant/:id', authMiddleware, isRestaurantOwner, getRestaurant)
router.get('/:id', authMiddleware, getOne)
router.put('/:id/status', authMiddleware, isRestaurantOwner, updateStatus)
router.delete('/:id', authMiddleware, cancel)

export default router