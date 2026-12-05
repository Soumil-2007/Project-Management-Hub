import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5013";

export const TOKEN_KEY = "token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("userName");
  localStorage.removeItem("role");
}

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function flattenValidationErrors(errors) {
  return Object.entries(errors)
    .map(([field, messages]) => {
      const msgs = Array.isArray(messages) ? messages.join(", ") : String(messages);
      return `${field}: ${msgs}`;
    })
    .join(" | ");
}

export function parseApiError(error) {
  if (axios.isCancel(error)) {
    return "Request cancelled.";
  }

  if (!error.response) {
    return "Network error. Check if the .NET backend is running.";
  }

  const { status, data } = error.response;
  const rawData = typeof data === "string" ? data : data;

  if (status === 401) {
    if (window.location.pathname !== "/login") {
      clearStoredSession();
      window.location.assign("/login");
    }
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "Access Denied: You do not have permission to perform this action.";
  }

  if (rawData && typeof rawData === "object") {
    if (rawData.errors && typeof rawData.errors === "object") {
      const flattened = flattenValidationErrors(rawData.errors);
      if (flattened) {
        return rawData.title ? `${rawData.title} ${flattened}` : flattened;
      }
    }
    if (rawData.message) {
      return rawData.message;
    }
  }

  if (status === 400) {
    return "Invalid request. Please check the submitted values.";
  }

  return `Request failed with status ${status}.`;
}

export default client;
