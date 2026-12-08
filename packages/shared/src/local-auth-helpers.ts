export function normalizeLocalUserId(userId: string): string {
  return userId.trim().toLowerCase();
}

export function validateLocalEmail(email: string): string | null {
  const normalizedEmail = email.trim();
  if (
    normalizedEmail.length < 3 ||
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return "Enter a valid email address.";
  }
  return null;
}

export function validateLocalPassword(password: string): string | null {
  if (password.length < 12) return "Use a password with at least 12 characters.";
  if (password.length > 128) return "Use a password with no more than 128 characters.";
  return null;
}
