const TOKEN_KEY = 'gl_api_token';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // localStorage may not be available
  }
}

export function clearAuthToken(): void {
  setAuthToken(null);
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
}
