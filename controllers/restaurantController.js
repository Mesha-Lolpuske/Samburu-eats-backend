import {
  getAllRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getMyRestaurants
} from '../services/restaurantService.js'
import { sendSuccess, sendList } from '../utils/sendResponse.js'

// GET /api/restaurants
export const getAll = async (req, res, next) => {
  try {
    const restaurants = await getAllRestaurants()
    sendList(res, restaurants)
  } catch (err) {
    next(err)
  }
}

// GET /api/restaurants/my
export const getMy = async (req, res, next) => {
  try {
    const restaurants = await getMyRestaurants(req.user.id)
    sendList(res, restaurants)
  } catch (err) {
    next(err)
  }
}

// GET /api/restaurants/:id
export const getOne = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantById(req.params.id)
    sendSuccess(res, restaurant)
  } catch (err) {
    next(err)
  }
}

// POST /api/restaurants
export const create = async (req, res, next) => {
  try {
    const restaurant = await createRestaurant(req.body, req.user.id)
    sendSuccess(res, restaurant, 201)
  } catch (err) {
    next(err)
  }
}

// PUT /api/restaurants/:id
export const update = async (req, res, next) => {
  try {
    const restaurant = await updateRestaurant(
      req.params.id,
      req.body,
      req.user.id
    )
    sendSuccess(res, restaurant)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/restaurants/:id
export const remove = async (req, res, next) => {
  try {
    const result = await deleteRestaurant(req.params.id, req.user.id)
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}