import { Router } from 'express'
import {
  getAll,
  getMy,
  getOne,
  create,
  update,
  remove
} from '../controllers/restaurantController.js'
import { getMenu, create as createMenuItem } from '../controllers/menuController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import { isRestaurantOwner } from '../middleware/roleMiddleware.js'

const router = Router()

// Public routes
router.get('/', getAll)
router.get('/my', authMiddleware, getMy)
router.get('/:id', getOne)
router.get('/:id/menu', getMenu)

// Protected routes
router.post('/', authMiddleware, isRestaurantOwner, create)
router.post('/:id/menu', authMiddleware, isRestaurantOwner, createMenuItem)
router.put('/:id', authMiddleware, isRestaurantOwner, update)
router.delete('/:id', authMiddleware, isRestaurantOwner, remove)

export default router