const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const AUTH_COOKIE_NAME = "b2b_token";

export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: ONE_DAY_MS,
    path: "/"
  };
}

export function getClearCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/"
  };
}
