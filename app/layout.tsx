import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import ClientLayout from "./client-layout"
import { AuthProvider } from "@/context/authContext" // <-- AuthProvider import qilindi

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Jasur Savdo - Biznes Boshqaruv Tizimi",
  description: "Qarzlar, firmalar, ishchilar va ro'yxatlarni boshqarish tizimi",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ClientLayout>{children}</ClientLayout>
    </AuthProvider>
  )
}

import "./globals.css"
