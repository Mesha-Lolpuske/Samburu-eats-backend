export const sendSuccess = (res, data, statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    data
  })
}

export const sendError = (res, message, statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    error: message
  })
}

export const sendList = (res, data) => {
  res.status(200).json({
    success: true,
    count: data.length,
    data
  })
}