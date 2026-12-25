// Batch 2 auth hardening: JWT in an httpOnly cookie (not localStorage).
// Frontend and backend are on different origins in production
// (static/Vercel frontend, Render backend), so the cookie needs
// SameSite=None + Secure there; on plain-http localhost that combo is
// rejected, so fall back to SameSite=Lax. Set CLIENT_ORIGINS in
// production to lock credentialed CORS to the real frontend origin(s).
const COOKIE_NAME = "hims_token";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // matches the 7d JWT expiry

function cookieOptions(req) {
  const secure =
    process.env.NODE_ENV === "production" ||
    req.secure ||
    req.headers["x-forwarded-proto"] === "https";
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
  };
}

function setAuthCookie(req, res, token) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(req), maxAge: MAX_AGE_MS });
}

function clearAuthCookie(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions(req));
}

// Cookie first; Authorization/x-auth-token headers remain as fallback
// for API clients and pre-Batch-2 sessions.
function getCookieToken(req) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE_NAME) return decodeURIComponent(rest.join("="));
  }
  return null;
}

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie, getCookieToken };
