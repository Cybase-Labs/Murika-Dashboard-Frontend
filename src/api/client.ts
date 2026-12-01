import axios from 'axios'
import { ACCESS_TOKEN } from '@/stores/auth-store'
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

const configuredApiBaseURL = browserSafeBaseUrl(
  import.meta.env.VITE_PUBLIC_API_BASE_URL || ''
)
const configuredFilesBaseURL = browserSafeBaseUrl(
  import.meta.env.VITE_PUBLIC_API_FILE_URL || ''
)

// During local development, Vite forwards these same-origin paths to the
// configured remote services. This avoids browser CORS preflight failures while
// keeping production requests pointed at their public API URLs.
const apiBaseURL = import.meta.env.DEV ? '/__murika-api' : configuredApiBaseURL

export const apiClient = axios.create({
  baseURL: apiBaseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getCookie(ACCESS_TOKEN)
  if (token && JSON.parse(token)) {
    config.headers.Authorization = `Bearer ${JSON.parse(token)}`
  }
  return config
})

export const filesBaseURL = import.meta.env.DEV
  ? '/__murika-files'
  : configuredFilesBaseURL

export const fileClient = axios.create({
  baseURL: filesBaseURL,
  headers: {
    Accept: 'application/json',
  },
})

fileClient.interceptors.request.use((config) => {
  const token = getCookie(ACCESS_TOKEN)
  if (token && JSON.parse(token)) {
    config.headers.Authorization = `Bearer ${JSON.parse(token)}`
  }
  return config
})
