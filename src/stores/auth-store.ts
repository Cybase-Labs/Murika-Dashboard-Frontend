import { create } from 'zustand'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

export const ACCESS_TOKEN = 'thisisjustarandomstring'
export const USER_INFO = 'user_info'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: string[]
  exp: Date
}

interface AuthState {
  auth: {
    user: AuthUser | null
    setUser: (user: AuthUser | null) => void
    accessToken: string
    setAccessToken: (accessToken: string) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

export const useAuthStore = create<AuthState>()((set) => {
  const cookieState = getCookie(ACCESS_TOKEN)
  const userInfoState = getCookie(USER_INFO)

  const initToken = cookieState ? JSON.parse(cookieState) : ''
  const initUser = userInfoState ? JSON.parse(userInfoState) : null

  return {
    auth: {
      user: initUser,
      setUser: (user) => set((state) => {
        setCookie(USER_INFO, JSON.stringify(user))
        return { ...state, auth: { ...state.auth, user } }
      }),
      accessToken: initToken,
      setAccessToken: (accessToken) =>
        set((state) => {
          setCookie(ACCESS_TOKEN, JSON.stringify(accessToken))
          return { ...state, auth: { ...state.auth, accessToken } }
        }),
      resetAccessToken: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          removeCookie(USER_INFO)
          return { ...state, auth: { ...state.auth, accessToken: '' } }
        }),
      reset: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          removeCookie(USER_INFO)
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: '' },
          }
        }),
    },
  }
})
