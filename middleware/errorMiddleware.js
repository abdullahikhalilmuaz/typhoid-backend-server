const notFound = (req, res) => {
  res
    .status(404)
    .json({ success: false, error: `Route not found: ${req.originalUrl}` });
};

// Centralized error handler — must have 4 args for Express to recognize it.
const errorHandler = (err, req, res, _next) => {
  console.error("[error]", err);
  const status =
    res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(status).json({
    success: false,
    error: err.message || "Internal server error.",
  });
};

module.exports = { notFound, errorHandler };
