const RAW_TARGET = (import.meta.env.VITE_APP_TARGET || "all").trim().toLowerCase();

export const APP_TARGET = ["team", "admin", "room_admin", "all"].includes(RAW_TARGET)
  ? RAW_TARGET
  : "all";

export const IS_COMBINED_TARGET = APP_TARGET === "all";
export const HAS_TEAM_UI = APP_TARGET === "all" || APP_TARGET === "team";
export const HAS_ADMIN_UI = APP_TARGET === "all" || APP_TARGET === "admin";
export const HAS_ROOM_ADMIN_UI = APP_TARGET === "all" || APP_TARGET === "room_admin";

export function isRoleAllowedInTarget(role) {
  if (APP_TARGET === "all") return true;
  return role === APP_TARGET;
}

export function getHomePathForTarget() {
  if (APP_TARGET === "admin") return "/admin";
  if (APP_TARGET === "room_admin") return "/room-admin";
  return "/";
}

export function getLoginPathForRole(role) {
  if (APP_TARGET === "admin") return "/admin/login";
  if (APP_TARGET === "room_admin") return "/login";
  return role === "admin" || role === "room_admin" ? "/admin/login" : "/team/login";
}
