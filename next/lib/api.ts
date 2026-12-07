export const SPRING_API_URL =
  process.env.NEXT_PUBLIC_SPRING_API_URL ?? "http://localhost:8080";

const TOKEN_KEY = "sb_access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

/** Spring API 호출 시 Bearer 토큰을 자동으로 붙여준다. */
export async function apiFetch(path: string, init: RequestInit = {}) {
  const token = getToken();
  const headers = new Headers(init.headers);

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${SPRING_API_URL}${path}`, { ...init, headers });
}
