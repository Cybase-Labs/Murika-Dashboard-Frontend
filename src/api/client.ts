import axios from "axios";
import { ACCESS_TOKEN } from "@/stores/auth-store";
import { getCookie } from '@/lib/cookies'

function browserSafeBaseUrl(value: string) {
  const normalized = value.trim().replace(/\/+$/, '')
  if (
    normalized.startsWith('http://') &&
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:'
  ) {
    return normalized.replace(/^http:\/\//, 'https://')
  }
  return normalized
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_PUBLIC_API_BASE_URL || '',
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
    const token = getCookie(ACCESS_TOKEN);
    if (token && JSON.parse(token)) {
      config.headers.Authorization = `Bearer ${JSON.parse(token)}`;
    }
    return config;
});

export const filesBaseURL = browserSafeBaseUrl(
  import.meta.env.VITE_PUBLIC_API_FILE_URL || ''
)

export const fileClient = axios.create({
  baseURL: filesBaseURL,
  headers: {
    "Accept": 'application/json',
    "Content-Type": "multipart/form-data",
  },
});

fileClient.interceptors.request.use((config) => {
    const token = getCookie(ACCESS_TOKEN);
    if (token && JSON.parse(token)) {
      config.headers.Authorization = `Bearer ${JSON.parse(token)}`;
    }
    return config;
});
