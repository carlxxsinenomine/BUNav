import rateLimit from "express-rate-limit";

/* =========================
   Rate Limiting (unchanged)
========================= */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per windowMs
  message: { error: "Too many requests from this IP, please try again after 15 minutes" },
  standardHeaders: true,
  legacyHeaders: false,
});

export const postPatchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 data modification requests per windowMs
  message: { error: "Too many database modification requests. Please wait a while before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});
