"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useRouter } from "next/navigation"

interface AuthContextType {
  token: string | null
  setToken: (token: string | null) => void
  logout: () => void
  isAuthenticated: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const storedToken = localStorage.getItem("jasur-savdo-token")
    if (process.env.NODE_ENV === "development") {
      console.log("AuthProvider: Loaded token from localStorage:", storedToken)
    }
    setToken(storedToken)
    setIsLoading(false)
  }, [])

  const logout = () => {
    if (process.env.NODE_ENV === "development") {
      console.log("AuthProvider: Logging out, clearing token")
    }
    setToken(null)
    localStorage.removeItem("jasur-savdo-token")
    router.push("/login")
  }

  return (
    <AuthContext.Provider
      value={{ token, setToken, logout, isAuthenticated: !!token, isLoading }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}