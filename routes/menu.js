import { Router } from 'express'
import {
  getOne,
  update,
  remove
} from '../controllers/menuController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import { isRestaurantOwner } from '../middleware/roleMiddleware.js'

const router = Router()

// Public — anyone can view a single menu item
router.get('/:id', getOne)

// Protected — only restaurant owners
router.put('/:id', authMiddleware, isRestaurantOwner, update)
router.delete('/:id', authMiddleware, isRestaurantOwner, remove)

export default router