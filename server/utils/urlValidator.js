/**
 * Validates and normalizes image/logo URLs.
 * Supports:
 * 1. Direct HTTPS image URLs
 * 2. Public Google Drive file share links (normalized for image embedding)
 * Rejects javascript:, data:, http:, and unsupported schemes.
 */
const LOCAL_ASSET_PATTERN = /^\/assets\/[a-zA-Z0-9/_-]+\.(png|jpe?g|webp|svg)$/i;

export function validateAndNormalizeImageUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null) {
    return { valid: true, url: "", normalized: false };
  }

  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return { valid: true, url: "", normalized: false };
  }

  if (LOCAL_ASSET_PATTERN.test(trimmed)) {
    return {
      valid: true,
      url: trimmed,
      normalized: false,
      source: "local_asset"
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Invalid URL format. Provide a valid HTTPS URL or Google Drive share link."
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Only HTTPS URLs are permitted (unsafe or non-HTTPS protocols are rejected)."
    };
  }

  const host = parsed.hostname.toLowerCase();

  // Normalize Google Drive file share links
  if (host === "drive.google.com") {
    if (parsed.pathname.includes("/folders/")) {
      return {
        valid: false,
        error: "Google Drive folder links cannot be embedded as images. Provide a specific file share link or direct HTTPS image URL."
      };
    }

    // Pattern 1: /file/d/<FILE_ID>/...
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    // Pattern 2: ?id=<FILE_ID> (e.g., /open?id=... or /uc?id=...)
    const idParam = parsed.searchParams.get("id");
    const fileId = fileMatch?.[1] || (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam) ? idParam : null);

    if (!fileId) {
      return {
        valid: false,
        error: "Unsupported Google Drive link. Use a file share link (/file/d/<id>/view) or a direct HTTPS image URL."
      };
    }

    return {
      valid: true,
      url: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
      normalized: true,
      source: "google_drive"
    };
  }

  return {
    valid: true,
    url: parsed.toString(),
    normalized: false,
    source: "https"
  };
}
