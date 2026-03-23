import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../api/services'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('smartpm_token')
    const saved = localStorage.getItem('smartpm_user')
    if (token && saved) {
      try {
        setUser(JSON.parse(saved))
        // verify token is still valid
        authAPI.me()
          .then(({ data }) => {
            setUser(data.user)
            localStorage.setItem('smartpm_user', JSON.stringify(data.user))
          })
          .catch(() => {
            localStorage.removeItem('smartpm_token')
            localStorage.removeItem('smartpm_user')
            setUser(null)
          })
          .finally(() => setLoading(false))
      } catch {
        setLoading(false)
      }
    } else {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await authAPI.login(credentials)
    localStorage.setItem('smartpm_token', data.token)
    localStorage.setItem('smartpm_user', JSON.stringify(data.user))
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await authAPI.register(payload)
    localStorage.setItem('smartpm_token', data.token)
    localStorage.setItem('smartpm_user', JSON.stringify(data.user))
    setUser(data.user)
    return data
  }, [])

  const logout = useCallback(async () => {
    try { await authAPI.logout() } catch {}
    localStorage.removeItem('smartpm_token')
    localStorage.removeItem('smartpm_user')
    setUser(null)
  }, [])

  const updateUser = useCallback((u) => {
    setUser(u)
    localStorage.setItem('smartpm_user', JSON.stringify(u))
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
