const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();

export const apiBaseUrl =
  configuredApiBaseUrl || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

type ApiOptions = RequestInit & {
  token?: string;
};

export async function apiRequest<T>(path: string, options: ApiOptions = {}) {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    throw new Error(
      import.meta.env.DEV
        ? "Cannot reach the SafeX API. Start the backend with npm.cmd run dev."
        : "Cannot reach the SafeX API. Check VITE_API_URL in the deployed frontend environment.",
      { cause: error },
    );
  }

  if (!response.ok) {
    if (!configuredApiBaseUrl && !import.meta.env.DEV && response.status === 404) {
      throw new Error("SafeX API URL is not configured for this deployment. Set VITE_API_URL in Vercel.");
    }

    const error = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(error?.message ?? "API request failed");
  }

  if (response.status === 204) {
    return null as T;
  }

  return (await response.json()) as T;
}
