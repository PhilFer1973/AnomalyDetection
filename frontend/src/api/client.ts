import axios from "axios";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000",
  timeout: 300000
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") {
      return detail;
    }
    if (error.code === "ECONNABORTED") {
      return "The operation is taking longer than expected. For a full 36-month GL extract, please wait and try again if it does not complete.";
    }
    if (error.message) {
      return error.message;
    }
  }
  return "The request could not be completed.";
}
