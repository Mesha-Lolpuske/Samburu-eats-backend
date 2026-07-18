import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'

// ================================
// GET ALL RESTAURANTS
// ================================
export const getAllRestaurants = async () => {
  const restaurants = await prisma.restaurant.findMany({
    where: { isOpen: true },
    include: {
      // include owner basic info
      owner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      // include count of menu items
      _count: {
        select: { menuItems: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return restaurants
}

// ================================
// GET ONE RESTAURANT
// ================================
export const getRestaurantById = async (id) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(id) },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      // include full menu grouped by category
      menuItems: {
        where: { isAvailable: true },
        orderBy: { category: 'asc' }
      }
    }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  return restaurant
}

// ================================
// CREATE RESTAURANT
// ================================
export const createRestaurant = async (data, ownerId) => {
  const { name, description, location, phone } = data

  // Validate required fields
  if (!name || !location) {
    throw createError('Name and location are required', 400)
  }

  const restaurant = await prisma.restaurant.create({
    data: {
      name,
      description: description || null,
      location,
      phone: phone || null,
      ownerId
    }
  })

  return restaurant
}

// ================================
// UPDATE RESTAURANT
// ================================
export const updateRestaurant = async (id, data, userId) => {
  // Check restaurant exists
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(id) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  // Check user owns this restaurant
  if (restaurant.ownerId !== userId) {
    throw createError('You are not authorized to update this restaurant', 403)
  }

  const updated = await prisma.restaurant.update({
    where: { id: Number(id) },
    data: {
      name: data.name || restaurant.name,
      description: data.description || restaurant.description,
      location: data.location || restaurant.location,
      phone: data.phone || restaurant.phone,
      isOpen: data.isOpen !== undefined ? data.isOpen : restaurant.isOpen
    }
  })

  return updated
}

// ================================
// DELETE RESTAURANT
// ================================
export const deleteRestaurant = async (id, userId) => {
  // Check restaurant exists
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(id) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  // Check user owns this restaurant
  if (restaurant.ownerId !== userId) {
    throw createError('You are not authorized to delete this restaurant', 403)
  }

  await prisma.restaurant.delete({
    where: { id: Number(id) }
  })

  return { message: 'Restaurant deleted successfully' }
}

// ================================
// GET MY RESTAURANTS
// ================================
export const getMyRestaurants = async (ownerId) => {
  const restaurants = await prisma.restaurant.findMany({
    where: { ownerId },
    include: {
      _count: {
        select: {
          menuItems: true,
          orders: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return restaurants
}