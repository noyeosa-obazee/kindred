class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiRequest(url, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 15000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: options.method || "GET",
      headers: options.body
        ? { "Content-Type": "application/json" }
        : undefined,
      credentials: "same-origin",
      signal: controller.signal,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const result =
      response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
      throw new ApiError(
        result?.error || `Request failed (${response.status}).`,
        response.status,
      );
    }

    return result;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.");
    }
    throw new ApiError("Unable to reach Kindred. Check your connection.");
  } finally {
    clearTimeout(timeout);
  }
}

export { ApiError, apiRequest };
