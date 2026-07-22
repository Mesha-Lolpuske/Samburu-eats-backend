import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'
import { io } from '../server.js'

// ================================
// PLACE AN ORDER
// ================================
export const placeOrder = async (customerId, data) => {
  const { restaurantId, items, deliveryAddress, notes } = data

  if (!restaurantId || !items || items.length === 0) {
    throw createError('Restaurant and items are required', 400)
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(restaurantId) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  if (!restaurant.isOpen) {
    throw createError('Restaurant is currently closed', 400)
  }

  let totalAmount = 0
  const orderItemsData = []

  for (const item of items) {
    const menuItem = await prisma.menuItem.findUnique({
      where: { id: Number(item.menuItemId) }
    })

    if (!menuItem) {
      throw createError(`Menu item ${item.menuItemId} not found`, 404)
    }

    if (!menuItem.isAvailable) {
      throw createError(`${menuItem.name} is currently unavailable`, 400)
    }

    if (menuItem.restaurantId !== Number(restaurantId)) {
      throw createError(`${menuItem.name} does not belong to this restaurant`, 400)
    }

    const itemTotal = menuItem.price * Number(item.quantity)
    totalAmount += itemTotal

    orderItemsData.push({
      menuItemId: menuItem.id,
      quantity: Number(item.quantity),
      price: menuItem.price
    })
  }

  const order = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        customerId,
        restaurantId: Number(restaurantId),
        totalAmount,
        deliveryAddress: deliveryAddress || null,
        notes: notes || null,
        status: 'PENDING',
        orderItems: {
          create: orderItemsData
        }
      },
      include: {
        orderItems: {
          include: {
            menuItem: {
              select: { id: true, name: true, price: true }
            }
          }
        },
        restaurant: {
          select: { id: true, name: true, location: true, phone: true }
        }
      }
    })

    return newOrder
  })

  // Notify restaurant owner instantly when a new order is placed
  // io.to("restaurant_2") sends only to users who joined that room
  // The restaurant owner joins "restaurant_2" when they open their dashboard
  io.to(`restaurant_${order.restaurantId}`).emit('new_order', {
    message: `New order received! Order #${order.id}`,
    order
  })

  return order
}

// ================================
// GET MY ORDERS (Customer)
// ================================
export const getMyOrders = async (customerId) => {
  const orders = await prisma.order.findMany({
    where: { customerId },
    include: {
      restaurant: {
        select: { id: true, name: true, location: true }
      },
      orderItems: {
        include: {
          menuItem: {
            select: { id: true, name: true, price: true }
          }
        }
      },
      payment: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return orders
}

// ================================
// GET ONE ORDER
// ================================
export const getOrderById = async (orderId, userId) => {
  const order = await prisma.order.findUnique({
    where: { id: Number(orderId) },
    include: {
      restaurant: {
        select: { id: true, name: true, location: true, phone: true, ownerId: true }
      },
      orderItems: {
        include: {
          menuItem: {
            select: { id: true, name: true, price: true }
          }
        }
      },
      payment: true,
      customer: {
        select: { id: true, name: true, email: true, phone: true }
      }
    }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  const isCustomer = order.customerId === userId
  const isOwner = order.restaurant.ownerId === userId

  if (!isCustomer && !isOwner) {
    throw createError('You are not authorized to view this order', 403)
  }

  return order
}

// ================================
// UPDATE ORDER STATUS (Restaurant owner)
// ================================
export const updateOrderStatus = async (orderId, status, userId) => {

  const order = await prisma.order.findUnique({
    where: { id: Number(orderId) },
    include: { restaurant: true }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  if (order.restaurant.ownerId !== userId) {
    throw createError('You are not authorized to update this order', 403)
  }

  const validStatuses = ['CONFIRMED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED']
  if (!validStatuses.includes(status)) {
    throw createError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(orderId) },
    data: { status }
  })

  // Notify the customer instantly when restaurant updates their order status
  // Customer joined "user_1" room after login
  // They see status changes without refreshing
  io.to(`user_${order.customerId}`).emit('order_status_updated', {
    message: `Your order #${orderId} is now ${status.toLowerCase()}`,
    orderId: Number(orderId),
    status
  })

  return updated
}

// ================================
// CANCEL ORDER (Customer)
// ================================
export const cancelOrder = async (orderId, customerId) => {
  const order = await prisma.order.findUnique({
    where: { id: Number(orderId) }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  if (order.customerId !== customerId) {
    throw createError('You are not authorized to cancel this order', 403)
  }

  if (order.status !== 'PENDING') {
    throw createError('You can only cancel a pending order', 400)
  }

  const cancelled = await prisma.order.update({
    where: { id: Number(orderId) },
    data: { status: 'CANCELLED' }
  })

  // Notify customer their order was cancelled
  io.to(`user_${customerId}`).emit('order_status_updated', {
    message: `Your order #${orderId} has been cancelled`,
    orderId: Number(orderId),
    status: 'CANCELLED'
  })

  return cancelled
}

// ================================
// GET RESTAURANT ORDERS (Owner)
// ================================
export const getRestaurantOrders = async (restaurantId, ownerId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(restaurantId) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  if (restaurant.ownerId !== ownerId) {
    throw createError('You are not authorized to view these orders', 403)
  }

  const orders = await prisma.order.findMany({
    where: { restaurantId: Number(restaurantId) },
    include: {
      customer: {
        select: { id: true, name: true, phone: true, email: true }
      },
      orderItems: {
        include: {
          menuItem: {
            select: { id: true, name: true, price: true }
          }
        }
      },
      payment: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return orders
}