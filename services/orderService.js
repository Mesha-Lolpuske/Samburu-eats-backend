import prisma from '../utils/prismaClient.js'
import createError from '../utils/createError.js'

// ================================
// PLACE AN ORDER
// ================================
export const placeOrder = async (customerId, data) => {
  const { restaurantId, items, deliveryAddress, notes } = data

  // 1. Validate required fields
  if (!restaurantId || !items || items.length === 0) {
    throw createError('Restaurant and items are required', 400)
  }

  // 2. Check restaurant exists and is open
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: Number(restaurantId) }
  })

  if (!restaurant) {
    throw createError('Restaurant not found', 404)
  }

  if (!restaurant.isOpen) {
    throw createError('Restaurant is currently closed', 400)
  }

  // 3. Verify all menu items exist and belong to this restaurant
  // and calculate total amount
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

    // Calculate item total
    const itemTotal = menuItem.price * Number(item.quantity)
    totalAmount += itemTotal

    orderItemsData.push({
      menuItemId: menuItem.id,
      quantity: Number(item.quantity),
      price: menuItem.price // save price at time of ordering
    })
  }

  // 4. Create order with all items in one transaction
  // A transaction means — either everything saves or nothing saves
  // If creating order succeeds but saving items fails — order is rolled back
  const order = await prisma.$transaction(async (tx) => {
    // Create the order
    const newOrder = await tx.order.create({
      data: {
        customerId,
        restaurantId: Number(restaurantId),
        totalAmount,
        deliveryAddress: deliveryAddress || null,
        notes: notes || null,
        status: 'PENDING',
        // Create all order items at the same time
        orderItems: {
          create: orderItemsData
        }
      },
      // Include items and restaurant in response
      include: {
        orderItems: {
          include: {
            menuItem: {
              select: {
                id: true,
                name: true,
                price: true
              }
            }
          }
        },
        restaurant: {
          select: {
            id: true,
            name: true,
            location: true,
            phone: true
          }
        }
      }
    })

    return newOrder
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
        select: {
          id: true,
          name: true,
          location: true
        }
      },
      orderItems: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true
            }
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
        select: {
          id: true,
          name: true,
          location: true,
          phone: true,
          ownerId: true
        }
      },
      orderItems: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true
            }
          }
        }
      },
      payment: true,
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true
        }
      }
    }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  // Only the customer or restaurant owner can view this order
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
    include: {
      restaurant: true
    }
  })

  if (!order) {
    throw createError('Order not found', 404)
  }

  // Only restaurant owner can update status
  if (order.restaurant.ownerId !== userId) {
    throw createError('You are not authorized to update this order', 403)
  }

  // Validate status
  const validStatuses = ['CONFIRMED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED']
  if (!validStatuses.includes(status)) {
    throw createError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(orderId) },
    data: { status }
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

  // Only the customer who placed the order can cancel it
  if (order.customerId !== customerId) {
    throw createError('You are not authorized to cancel this order', 403)
  }

  // Can only cancel if still pending
  if (order.status !== 'PENDING') {
    throw createError('You can only cancel a pending order', 400)
  }

  const cancelled = await prisma.order.update({
    where: { id: Number(orderId) },
    data: { status: 'CANCELLED' }
  })

  return cancelled
}

// ================================
// GET RESTAURANT ORDERS (Owner)
// ================================
export const getRestaurantOrders = async (restaurantId, ownerId) => {
  // Verify owner owns this restaurant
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
        select: {
          id: true,
          name: true,
          phone: true,
          email: true
        }
      },
      orderItems: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true
            }
          }
        }
      },
      payment: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return orders
}