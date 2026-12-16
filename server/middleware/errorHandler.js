/* =========================
   Centralized error handler
=========================

   Every route still catches and formats its own errors with the exact
   response shapes used by the original server. This handler is therefore
   exported as a reusable utility but intentionally NOT mounted in index.js,
   so no existing error response shape is altered.
*/
export function errorHandler(err, _req, res, next) {
  console.error("Unhandled error:", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Internal server error" });
}

export default errorHandler;
