const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export async function api(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = { message: "Server returned an invalid response" };
  }
  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export { API_URL };
