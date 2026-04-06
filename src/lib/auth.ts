export const COOKIE_NAME = "preview_auth";
export const COOKIE_MAX_AGE = 60 * 60 * 4;

export function getPreviewPassword(): string {
  const pw = process.env.PREVIEW_PASSWORD;
  if (!pw) throw new Error("PREVIEW_PASSWORD environment variable is not set");
  return pw;
}

export function isValidPassword(candidate: string | null): boolean {
  if (!candidate) return false;
  try { return candidate === getPreviewPassword(); }
  catch { return false; }
}
