const notFound = (req, res, next) => {
  const err = new Error(`Cannot ${req.method} ${req.url}`)
  err.status = 404
  next(err)
}

export default notFound