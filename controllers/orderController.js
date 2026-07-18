import {
  placeOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  getRestaurantOrders
} from '../services/orderService.js'
import { sendSuccess, sendList } from '../utils/sendResponse.js'

// POST /api/orders
export const place = async (req, res, next) => {
  try {
    const order = await placeOrder(req.user.id, req.body)
    sendSuccess(res, order, 201)
  } catch (err) {
    next(err)
  }
}

// GET /api/orders
export const getMy = async (req, res, next) => {
  try {
    const orders = await getMyOrders(req.user.id)
    sendList(res, orders)
  } catch (err) {
    next(err)
  }
}

// GET /api/orders/:id
export const getOne = async (req, res, next) => {
  try {
    const order = await getOrderById(req.params.id, req.user.id)
    sendSuccess(res, order)
  } catch (err) {
    next(err)
  }
}

// PUT /api/orders/:id/status
export const updateStatus = async (req, res, next) => {
  try {
    const order = await updateOrderStatus(
      req.params.id,
      req.body.status,
      req.user.id
    )
    sendSuccess(res, order)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/orders/:id
export const cancel = async (req, res, next) => {
  try {
    const order = await cancelOrder(req.params.id, req.user.id)
    sendSuccess(res, order)
  } catch (err) {
    next(err)
  }
}

// GET /api/orders/restaurant/:id
export const getRestaurant = async (req, res, next) => {
  try {
    const orders = await getRestaurantOrders(req.params.id, req.user.id)
    sendList(res, orders)
  } catch (err) {
    next(err)
  }
}