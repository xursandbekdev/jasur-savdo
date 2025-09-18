"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Building2, UserCheck, List, TrendingUp, DollarSign } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/context/authContext"

export default function DashboardPage() {
  const router = useRouter()
  
  const modules = [
    {
      title: "Qarzlar",
      description: "Mijozlar qarzi boshqaruvi",
      icon: Users,
      href: "/loans",
      color: "from-red-500 to-red-600",
      count: "24",
    },
    {
      title: "Firmalar",
      description: "Kompaniyalar ma'lumotlari",
      icon: Building2,
      href: "/companies",
      color: "from-blue-500 to-blue-600",
      count: "8",
    },
    {
      title: "Ishchilar",
      description: "Xodimlar maosh hisobi",
      icon: UserCheck,
      href: "/employees",
      color: "from-green-500 to-green-600",
      count: "12",
    },
    {
      title: "Ro'yxatlar",
      description: "Mahsulotlar ro'yxati",
      icon: List,
      href: "/lists",
      color: "from-purple-500 to-purple-600",
      count: "156",
    },
  ]

  const stats = [
    { title: "Jami qarz", value: "12,450,000", icon: DollarSign, change: "+12%" },
    { title: "Faol mijozlar", value: "24", icon: Users, change: "+3%" },
    { title: "Oylik savdo", value: "45,200,000", icon: TrendingUp, change: "+18%" },
  ]

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Bosh sahifa</h1>
          <p className="text-muted-foreground mt-1">Xush kelibsiz</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <Card
            key={index}
            className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-200 transform hover:scale-105"
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">{stat.title}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  <p className="text-green-500 text-sm mt-1">{stat.change}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center animate-pulse">
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {modules.map((module, index) => (
          <Link key={index} href={module.href}>
            <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-200 transform hover:scale-[1.02] cursor-pointer group">
              <CardHeader className="pb-3">
                <div
                  className={`w-12 h-12 bg-gradient-to-br ${module.color} rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-200`}
                >
                  <module.icon className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-foreground text-lg">{module.title}</CardTitle>
                <p className="text-muted-foreground text-sm">{module.description}</p>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-foreground">{module.count}</span>
                  <span className="text-muted-foreground text-sm">ta element</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
