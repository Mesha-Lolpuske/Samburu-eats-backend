import {
  getMenuByRestaurant,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
} from '../services/menuService.js'
import { sendSuccess, sendList } from '../utils/sendResponse.js'

// GET /api/restaurants/:id/menu
export const getMenu = async (req, res, next) => {
  try {
    const menu = await getMenuByRestaurant(req.params.id)
    sendSuccess(res, menu)
  } catch (err) {
    next(err)
  }
}

// GET /api/menu/:id
export const getOne = async (req, res, next) => {
  try {
    const menuItem = await getMenuItemById(req.params.id)
    sendSuccess(res, menuItem)
  } catch (err) {
    next(err)
  }
}

// POST /api/restaurants/:id/menu
export const create = async (req, res, next) => {
  try {
    const menuItem = await createMenuItem(
      req.params.id,
      req.body,
      req.user.id
    )
    sendSuccess(res, menuItem, 201)
  } catch (err) {
    next(err)
  }
}

// PUT /api/menu/:id
export const update = async (req, res, next) => {
  try {
    const menuItem = await updateMenuItem(
      req.params.id,
      req.body,
      req.user.id
    )
    sendSuccess(res, menuItem)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/menu/:id
export const remove = async (req, res, next) => {
  try {
    const result = await deleteMenuItem(req.params.id, req.user.id)
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}