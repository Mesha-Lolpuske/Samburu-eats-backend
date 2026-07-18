import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'

// ================================
// GET ALL MENU ITEMS FOR A RESTAURANT
// ================================
export const getMenuByRestaurant = async (restaurantId) => {

  // First check restaurant exists
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(restaurantId) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  // Get all available menu items grouped by category
  const menuItems = await prisma.menuItem.findMany({
    where: {
      restaurantId: Number(restaurantId),
      isAvailable: true
    },
    orderBy: { category: 'asc' }
  })

  // Group items by category
  // This turns a flat array into an object grouped by category
  // e.g { "Starters": [...], "Main Course": [...], "Drinks": [...] }
  const groupedMenu = menuItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = []
    }
    acc[item.category].push(item)
    return acc
  }, {})

  return groupedMenu
}

// ================================
// GET ONE MENU ITEM
// ================================
export const getMenuItemById = async (id) => {
  const menuItem = await prisma.menuItem.findUnique({
    where: { id: Number(id) },
    include: {
      restaurant: {
        select: {
          id: true,
          name: true,
          location: true
        }
      }
    }
  })

  if (!menuItem) {
    throw createError('Menu item not found', 404)
  }

  return menuItem
}

// ================================
// CREATE MENU ITEM
// ================================
export const createMenuItem = async (restaurantId, data, userId) => {
  const { name, description, price, category } = data

  // Validate required fields
  if (!name || !price || !category) {
    throw createError('Name, price and category are required', 400)
  }

  // Check restaurant exists
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(restaurantId) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  // Check user owns this restaurant
  if (restaurant.ownerId !== userId) {
    throw createError('You are not authorized to add items to this restaurant', 403)
  }

  const menuItem = await prisma.menuItem.create({
    data: {
      name,
      description: description || null,
      price: Number(price),
      category,
      restaurantId: Number(restaurantId)
    }
  })

  return menuItem
}

// ================================
// UPDATE MENU ITEM
// ================================
export const updateMenuItem = async (id, data, userId) => {

  // Check menu item exists
  const menuItem = await prisma.menuItem.findUnique({
    where: { id: Number(id) },
    include: { restaurant: true }
  })

  if (!menuItem) {
    throw createError('Menu item not found', 404)
  }

  // Check user owns the restaurant this item belongs to
  if (menuItem.restaurant.ownerId !== userId) {
    throw createError('You are not authorized to update this item', 403)
  }

  const updated = await prisma.menuItem.update({
    where: { id: Number(id) },
    data: {
      name: data.name || menuItem.name,
      description: data.description || menuItem.description,
      price: data.price ? Number(data.price) : menuItem.price,
      category: data.category || menuItem.category,
      isAvailable: data.isAvailable !== undefined
        ? data.isAvailable
        : menuItem.isAvailable
    }
  })

  return updated
}

// ================================
// DELETE MENU ITEM
// ================================
export const deleteMenuItem = async (id, userId) => {

  // Check menu item exists
  const menuItem = await prisma.menuItem.findUnique({
    where: { id: Number(id) },
    include: { restaurant: true }
  })

  if (!menuItem) {
    throw createError('Menu item not found', 404)
  }

  // Check user owns the restaurant
  if (menuItem.restaurant.ownerId !== userId) {
    throw createError('You are not authorized to delete this item', 403)
  }

  await prisma.menuItem.delete({
    where: { id: Number(id) }
  })

  return { message: 'Menu item deleted successfully' }
}