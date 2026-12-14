export function errorHandler(err, req, res, _next) {
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({
      message: `A record with that ${field} already exists.`
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier." });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }

  const status = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === "production";

  if (status >= 500) {
    console.error("[ServerError]", err);
  }

  return res.status(status).json({
    message: status >= 500 && isProd ? "An unexpected server error occurred." : err.message || "Request failed."
  });
}
