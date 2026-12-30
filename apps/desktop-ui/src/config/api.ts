import axios from "axios";

const api = axios.create({
  // When VITE_API_URL is set to "" (empty string) in offline single-server builds,
  // Axios sends requests to the same origin serving the frontend.
  baseURL:
    import.meta.env.VITE_API_URL !== undefined
      ? import.meta.env.VITE_API_URL
      : "http://localhost:5000",
  timeout: 10000,
});

export default api;
