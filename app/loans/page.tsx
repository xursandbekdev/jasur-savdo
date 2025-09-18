"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { CameraCapture } from "@/components/ui/camera-capture"
import { Plus, Eye, Edit, Trash2, Search, DollarSign, History, CreditCard, Camera } from "lucide-react"
import { useAuth } from "@/context/authContext"
import { toast } from "@/components/ui/use-toast"
import { memo } from "react"

interface PaymentHistory {
  id: number
  amount: number
  status: "berdi" | "oldi"
  date: string
  note: string
  recorded_by: string
}

interface Loan {
  id: number
  name: string
  info: string
  phone: string
  image: string | null
  totalDebt: number
  recorded_by: string
  is_deleted: boolean
  created_at: string
  updated_at: string
  paymentHistory: PaymentHistory[]
}

interface ApiResponse {
  current_page: number
  data: Loan[]
  first_page_url: string
  from: number
  last_page: number
  last_page_url: string
  links: { url: string | null; label: string; active: boolean }[]
  next_page_url: string | null
  path: string
  per_page: number
  prev_page_url: string | null
  to: number
  total: number
}

const API_BASE_URL = "https://adminapi.jasur-savdo.uz/api/clients"

// Memoized LoanCard Component
const LoanCard = memo(({ loan, onView, onPayment, onEdit, onDelete }: {
  loan: Loan
  onView: () => void
  onPayment: () => void
  onEdit: () => void
  onDelete: () => void
}) => (
  <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300 transform hover:scale-[1.02] animate-in fade-in-0">
    <CardContent className="p-4">
      <div className="flex items-start space-x-4">
        <Avatar className="w-16 h-16 ring-2 ring-red-500/20">
          <AvatarImage src={loan.image || "/placeholder.svg"} />
          <AvatarFallback className="bg-gradient-to-br from-red-500 to-red-600 text-white">
            {loan.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-foreground text-lg truncate">{loan.name}</h3>
            <Badge variant={loan.totalDebt > 0 ? "destructive" : "default"} className="animate-pulse">
              {loan.totalDebt > 0 ? "Faol" : "To'langan"}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mb-1">{loan.info}</p>
          <p className="text-foreground text-sm mb-3">{loan.phone}</p>
          <div className="bg-gradient-to-r from-red-500/10 to-red-600/10 rounded-lg p-3 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground text-sm">Jami qarz:</span>
              <span className="text-red-500 font-bold text-xl">
                {new Intl.NumberFormat("uz-UZ").format(loan.totalDebt)} so'm
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={onView}
              className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200 flex-1"
            >
              <Eye className="w-4 h-4 mr-1" />
              Ko'rish
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onPayment}
              className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200 flex-1"
            >
              <CreditCard className="w-4 h-4 mr-1" />
              To'lov
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onEdit}
              className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onDelete}
              className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
))

LoanCard.displayName = "LoanCard"

export default function LoansPage() {
  const { token } = useAuth()
  const [loans, setLoans] = useState<Loan[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; loanId: number | null }>({
    open: false,
    loanId: null,
  })
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const [newLoan, setNewLoan] = useState({
    name: "",
    info: "",
    phone: "",
    image: "",
    amount: "",
    recorded_by: "Jasur",
  })

  const [editLoan, setEditLoan] = useState({
    name: "",
    info: "",
    phone: "",
    image: "",
  })

  const [paymentData, setPaymentData] = useState({
    amount: "",
    status: "berdi" as "berdi" | "oldi",
    note: "",
    recorded_by: "Jasur",
  })

  const fetchLoans = useCallback(async (page: number = 1) => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(
        `${API_BASE_URL}?is_deleted=false&page=${page}&per_page=10`,
        {
          method: "GET",
          headers: {
            accept: "application/json",
            Authorization: `Bearer ${token}`,
            "X-CSRF-TOKEN": "",
          },
        }
      )
      if (!response.ok) throw new Error("Failed to fetch loans")
      const data: ApiResponse = await response.json()
      setLoans(
        data.data.map((loan) => ({
          ...loan,
          //@ts-ignore
          totalDebt: Number.parseFloat(loan.debt),
          paymentHistory: [
            {
              id: loan.id,
              //@ts-ignore
              amount: Number.parseFloat(loan.debt),
              status: "oldi",
              date: loan.created_at.split("T")[0],
              note: "Boshlang'ich qarz",
              recorded_by: loan.recorded_by,
            },
          ],
        }))
      )
      setCurrentPage(data.current_page)
      setTotalPages(data.last_page)
      setError(null)
    } catch (err) {
      setError("Mijozlarni yuklashda xatolik yuz berdi. Iltimos, qayta urinib ko'ring.")
      toast({
        variant: "destructive",
        title: "Mijozlarni yuklashda xatolik yuz berdi",
        description: "Iltimos, qayta urinib ko'ring.",
      })
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const fetchLoanDetails = useCallback(async (loanId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${loanId}`, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${token}`,
          "X-CSRF-TOKEN": "",
        },
      })
      if (!response.ok) throw new Error("Failed to fetch loan details")
      const data = await response.json()
      const loan = data.client
      return {
        ...loan,
        totalDebt: Number.parseFloat(loan.debt),
        paymentHistory: loan.debts.map((debt: any) => ({
          id: debt.id,
          amount: Number.parseFloat(debt.amount),
          status: debt.status,
          date: debt.created_at.split("T")[0],
          note: debt.note || (debt.status === "berdi" ? "To'lov" : "Qo'shimcha qarz"),
          recorded_by: debt.recorded_by,
        })),
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Qarz tafsilotlarini yuklashda xatolik yuz berdi",
        description: "Iltimos, qayta urinib ko'ring.",
      })
      return null
    }
  }, [token])

  useEffect(() => {
    fetchLoans(currentPage)
  }, [fetchLoans, currentPage])

  const handleAddLoan = useCallback(async () => {
    if (newLoan.name && newLoan.phone && newLoan.amount) {
      try {
        const response = await fetch(API_BASE_URL, {
          method: "POST",
          headers: {
            accept: "application/json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": "",
          },
          body: JSON.stringify({
            name: newLoan.name,
            info: newLoan.info,
            phone: newLoan.phone,
            image: newLoan.image || null,
            debt: newLoan.amount,
            recorded_by: newLoan.recorded_by,
          }),
        })
        if (!response.ok) throw new Error("Failed to add loan")
        await fetchLoans(currentPage)
        setNewLoan({
          name: "",
          info: "",
          phone: "",
          image: "",
          amount: "",
          recorded_by: "Jasur",
        })
        setIsAddDialogOpen(false)
        setError(null)
        toast({
          title: "Yangi qarz qo'shildi",
          description: `${newLoan.name} uchun qarz muvaffaqiyatli qo'shildi.`,
        })
      } catch (err) {
        setError("Mijoz qo'shishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring.")
        toast({
          variant: "destructive",
          title: "Mijoz qo'shishda xatolik yuz berdi",
          description: "Iltimos, qayta urinib ko'ring.",
        })
      }
    } else {
      toast({
        // variant: "warning",
        title: "Ma'lumotlarni to'ldiring",
        description: "Iltimos, barcha majburiy maydonlarni to'ldiring.",
      })
    }
  }, [newLoan, token, currentPage, fetchLoans])

  const handleEdit = useCallback(async () => {
    if (selectedLoan) {
      try {
        const response = await fetch(`${API_BASE_URL}/${selectedLoan.id}`, {
          method: "PUT",
          headers: {
            accept: "application/json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": "",
          },
          body: JSON.stringify({
            name: editLoan.name,
            info: editLoan.info,
            phone: editLoan.phone,
            image: editLoan.image || null,
            recorded_by: selectedLoan.recorded_by,
          }),
        })
        if (!response.ok) throw new Error("Failed to update loan")
        await fetchLoans(currentPage)
        setIsEditDialogOpen(false)
        setError(null)
        toast({
          title: "Ma'lumotlar yangilandi",
          description: `${editLoan.name} uchun ma'lumotlar muvaffaqiyatli yangilandi.`,
        })
      } catch (err) {
        setError("Mijoz ma'lumotlarini yangilashda xatolik yuz berdi. Iltimos, qayta urinib ko'ring.")
        toast({
          variant: "destructive",
          title: "Ma'lumotlar yangilashda xatolik yuz berdi",
          description: "Iltimos, qayta urinib ko'ring.",
        })
      }
    }
  }, [editLoan, selectedLoan, token, currentPage, fetchLoans])

  const handleDelete = useCallback(async (loanId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${loanId}`, {
        method: "DELETE",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${token}`,
          "X-CSRF-TOKEN": "",
        },
      })
      if (!response.ok) throw new Error("Failed to delete loan")
      await fetchLoans(currentPage)
      setDeleteConfirm({ open: false, loanId: null })
      setError(null)
      toast({
        title: "Qarz o'chirildi",
        description: "Qarz muvaffaqiyatli o'chirildi.",
      })
    } catch (err) {
      setError("Qarzni o'chirishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring.")
      toast({
        variant: "destructive",
        title: "Qarzni o'chirishda xatolik yuz berdi",
        description: "Iltimos, qayta urinib ko'ring.",
      })
    }
  }, [token, currentPage, fetchLoans])

  const handlePayment = useCallback(async () => {
    if (selectedLoan && paymentData.amount) {
      try {
        const response = await fetch(`${API_BASE_URL}/${selectedLoan.id}/change-debt`, {
          method: "POST",
          headers: {
            accept: "application/json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": "",
          },
          body: JSON.stringify({
            amount: paymentData.amount,
            status: paymentData.status,
            recorded_by: paymentData.recorded_by,
            note: paymentData.note || (paymentData.status === "berdi" ? "To'lov" : "Qo'shimcha qarz"),
          }),
        })
        if (!response.ok) throw new Error("Failed to update debt")
        const updatedLoan = await fetchLoanDetails(selectedLoan.id)
        if (updatedLoan) {
          setLoans(
            loans.map((loan) =>
              loan.id === selectedLoan.id ? updatedLoan : loan
            )
          )
          setSelectedLoan(updatedLoan)
        }
        setPaymentData({ amount: "", status: "berdi", note: "", recorded_by: "Jasur" })
        setIsPaymentDialogOpen(false)
        setError(null)
        toast({
          title: paymentData.status === "berdi" ? "To'lov muvaffaqiyatli qilindi" : "Qarz muvaffaqiyatli qo'shildi",
          description: `${selectedLoan.name} uchun ${new Intl.NumberFormat("uz-UZ").format(Number.parseFloat(paymentData.amount))} ${paymentData.status === "berdi" ? "to'lov qilindi" : "qarz qo'shildi"}.`,
        })
      } catch (err) {
        setError("To'lovni amalga oshirishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring.")
        toast({
          variant: "destructive",
          title: "To'lovni amalga oshirishda xatolik yuz berdi",
          description: "Iltimos, qayta urinib ko'ring.",
        })
      }
    } else {
      toast({
        variant: "warning",
        title: "Ma'lumotlarni to'ldiring",
        description: "Iltimos, to'lov miqdorini kiriting.",
      })
    }
  }, [paymentData, selectedLoan, token, fetchLoanDetails, loans])

  const handleViewLoan = useCallback(async (loan: Loan) => {
    const updatedLoan = await fetchLoanDetails(loan.id)
    if (updatedLoan) {
      setSelectedLoan(updatedLoan)
      setIsViewDialogOpen(true)
    }
  }, [fetchLoanDetails])

  const filteredLoans = useMemo(() => {
    
    return loans.filter(
      (loan) => loan.name.toLowerCase().includes(searchTerm.toLowerCase()) || loan.phone.includes(searchTerm)
    )
  }, [loans, searchTerm])

  const formatCurrency = useCallback((amount: number) => {
    if (amount===0) return

    return new Intl.NumberFormat("uz-UZ").format(amount) + " so'm"
  }, [])
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-foreground">Yuklanmoqda...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500">
      {error && (
        <div className="bg-red-500/10 text-red-500 p-4 rounded-lg">
          {error}
        </div>
      )}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Qarzlar</h1>
          <p className="text-muted-foreground mt-1">Mijozlar qarzi boshqaruvi</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Yangi qarz
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border text-foreground max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
            <DialogHeader>
              <DialogTitle>Yangi qarz qo'shish</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={newLoan.image || "/placeholder.svg?height=64&width=64"} />
                  <AvatarFallback>{newLoan.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <CameraCapture
                    onCapture={(imageUrl) => setNewLoan({ ...newLoan, image: imageUrl })}
                    trigger={
                      <Button
                        variant="outline"
                        className="w-full hover:bg-accent transition-colors duration-200 bg-transparent"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        Rasm olish
                      </Button>
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="name">Mijoz ismi</Label>
                <Input
                  id="name"
                  value={newLoan.name}
                  onChange={(e) => setNewLoan({ ...newLoan, name: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Mijoz ismini kiriting"
                />
              </div>
              <div>
                <Label htmlFor="info">Ma'lumot</Label>
                <Textarea
                  id="info"
                  value={newLoan.info}
                  onChange={(e) => setNewLoan({ ...newLoan, info: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Qo'shimcha ma'lumot"
                />
              </div>
              <div>
                <Label htmlFor="phone">Telefon raqami</Label>
                <Input
                  id="phone"
                  value={newLoan.phone}
                  onChange={(e) => setNewLoan({ ...newLoan, phone: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="+998901234567"
                />
              </div>
              <div>
                <Label htmlFor="amount">Miqdor</Label>
                <Input
                  id="amount"
                  type="number"
                  value={newLoan.amount}
                  onChange={(e) => setNewLoan({ ...newLoan, amount: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="recorded_by">Kim berdi</Label>
                <Select
                  value={newLoan.recorded_by}
                  onValueChange={(value) => setNewLoan({ ...newLoan, recorded_by: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Jasur">Jasur</SelectItem>
                    <SelectItem value="Nodira">Nodira</SelectItem>
                    <SelectItem value="Hilola">Hilola</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAddLoan}
                className="w-full bg-red-600 hover:bg-red-700 transition-all duration-200 transform hover:scale-105"
              >
                Qo'shish
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Card className="bg-card/50 border-border backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Mijoz ismi yoki telefon raqami bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50 border-border text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
            />
          </div>
        </CardContent>
      </Card>
      <div className="block lg:hidden">
        <div className="space-y-4">
          {filteredLoans.map((loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              onView={() => handleViewLoan(loan)}
              onPayment={() => {
                setSelectedLoan(loan)
                setIsPaymentDialogOpen(true)
              }}
              onEdit={() => {
                setSelectedLoan(loan)
                setEditLoan({
                  name: loan.name,
                  info: loan.info,
                  phone: loan.phone,
                  image: loan.image || "",
                })
                setIsEditDialogOpen(true)
              }}
              onDelete={() => setDeleteConfirm({ open: true, loanId: loan.id })}
            />
          ))}
        </div>
      </div>
      <div className="hidden lg:block">
        <Card className="bg-card/50 border-border backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center">
              <DollarSign className="w-5 h-5 mr-2" />
              Qarzlar ro'yxati
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="text-muted-foreground">Mijoz</TableHead>
                  <TableHead className="text-muted-foreground">Telefon</TableHead>
                  <TableHead className="text-muted-foreground">Sana</TableHead>
                  <TableHead className="text-muted-foreground">Jami qarz</TableHead>
                  <TableHead className="text-muted-foreground">Holat</TableHead>
                  <TableHead className="text-muted-foreground">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLoans.map((loan) => (
                  <TableRow key={loan.id} className="border-border hover:bg-accent/50 transition-colors duration-200">
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={loan.image || "/placeholder.svg"} />
                          <AvatarFallback>{loan.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-foreground">{loan.name}</div>
                          <div className="text-sm text-muted-foreground">{loan.info}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground">{loan.phone}</TableCell>
                    <TableCell className="text-foreground">{loan.created_at.split("T")[0]}</TableCell>
                    <TableCell className="text-foreground font-medium">{formatCurrency(loan.totalDebt)}</TableCell>
                    <TableCell>
                      <Badge variant={loan.totalDebt > 0 ? "destructive" : "default"}>
                        {loan.totalDebt > 0 ? "Faol" : "To'langan"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleViewLoan(loan)}
                          className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedLoan(loan)
                            setIsPaymentDialogOpen(true)
                          }}
                          className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200"
                        >
                          <CreditCard className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedLoan(loan)
                            setEditLoan({
                              name: loan.name,
                              info: loan.info,
                              phone: loan.phone,
                              image: loan.image || "",
                            })
                            setIsEditDialogOpen(true)
                          }}
                          className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteConfirm({ open: true, loanId: loan.id })}
                          className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex justify-between mt-4">
              <Button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="bg-red-600 hover:bg-red-700"
              >
                Oldingi
              </Button>
              <span className="text-foreground">
                Sahifa {currentPage} / {totalPages}
              </span>
              <Button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="bg-red-600 hover:bg-red-700"
              >
                Keyingi
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-4xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <History className="w-5 h-5 mr-2" />
              Qarz tafsilotlari va to'lov tarixi
            </DialogTitle>
          </DialogHeader>
          {selectedLoan && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4 p-4 bg-accent/20 rounded-lg">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={selectedLoan.image || "/placeholder.svg"} />
                  <AvatarFallback>{selectedLoan.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-foreground">{selectedLoan.name}</h3>
                  <p className="text-muted-foreground">{selectedLoan.info}</p>
                  <p className="text-foreground">{selectedLoan.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Jami qarz</p>
                  <p className="text-2xl font-bold text-red-500">{formatCurrency(selectedLoan.totalDebt)}</p>
                </div>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-foreground mb-4">To'lov tarixi</h4>
                <div className="space-y-3">
                  {selectedLoan.paymentHistory.map((payment) => (
                    <div
                      key={payment.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 hover:scale-[1.02] ${
                        payment.status === "oldi" ? "bg-red-500/10 border-red-500/20" : "bg-green-500/10 border-green-500/20"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${payment.status === "oldi" ? "bg-red-500" : "bg-green-500"}`}
                        />
                        <div>
                          <p className="font-medium text-foreground">
                            {payment.status === "oldi" ? "Qarz olindi" : "To'lov qilindi"}
                          </p>
                    
                          {/* <p className="text-sm text-muted-foreground">{payment.note}</p> */}
                          <p className="text-sm  text-muted-foreground">Kim yozdi : {payment.recorded_by}</p>
                     
                          
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${payment.status === "oldi" ? "text-red-500" : "text-green-500"}`}>
                          {payment.status === "oldi" ? "+" : "-"}
                          {formatCurrency(payment.amount)}
                        </p>
                        <p className="text-sm text-muted-foreground">{payment.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>To'lov / Qarz qo'shish</DialogTitle>
          </DialogHeader>
          {selectedLoan && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Mijoz</p>
                <p className="font-medium text-foreground">{selectedLoan.name}</p>
                <p className="text-sm text-muted-foreground mt-2">Joriy qarz</p>
                <p className="text-xl font-bold text-red-500">{formatCurrency(selectedLoan.totalDebt)}</p>
              </div>
              <div>
                <Label htmlFor="paymentType">Amal turi</Label>
                <Select
                  value={paymentData.status}
                  onValueChange={(value: "berdi" | "oldi") => setPaymentData({ ...paymentData, status: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="berdi">To'lov qilish</SelectItem>
                    <SelectItem value="oldi">Qarz qo'shish</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="paymentAmount">Miqdor</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="recorded_by">Kim berdi</Label>
                <Select
                  value={paymentData.recorded_by}
                  onValueChange={(value) => setPaymentData({ ...paymentData, recorded_by: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Jasur">Jasur</SelectItem>
                    <SelectItem value="Nodira">Nodira</SelectItem>
                    <SelectItem value="Hilola">Hilola</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handlePayment}
                className={`w-full transition-all duration-200 transform hover:scale-105 ${
                  paymentData.status === "berdi" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                }`}
                disabled={!paymentData.amount}
              >
                {paymentData.status === "berdi" ? "To'lovni tasdiqlash" : "Qarzni qo'shish"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>Mijoz ma'lumotlarini tahrirlash</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* <div className="flex items-center space-x-4">
              <Avatar className="w-16 h-16">
                <AvatarImage src={editLoan.image || "/placeholder.svg?height=64&width=64"} />
                <AvatarFallback>{editLoan.name.charAt(0)}</AvatarFallback>
              </Avatar> */}
              {/* <div className="flex-1">
                <CameraCapture
                  onCapture={(imageUrl) => setEditLoan({ ...editLoan, image: imageUrl })}
                  trigger={
                    <Button
                      variant="outline"
                      className="w-full hover:bg-accent transition-colors duration-200 bg-transparent"
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      Rasm o'zgartirish
                    </Button>
                  }
                />
              </div> */}
            {/* </div> */}
            <div>
              <Label htmlFor="editName">Mijoz ismi</Label>
              <Input
                id="editName"
                value={editLoan.name}
                onChange={(e) => setEditLoan({ ...editLoan, name: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="Mijoz ismini kiriting"
              />
            </div>
            <div>
              <Label htmlFor="editInfo">Ma'lumot</Label>
              <Textarea
                id="editInfo"
                value={editLoan.info}
                onChange={(e) => setEditLoan({ ...editLoan, info: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="Qo'shimcha ma'lumot"
              />
            </div>
            <div>
              <Label htmlFor="editPhone">Telefon raqami</Label>
              <Input
                id="editPhone"
                value={editLoan.phone}
                onChange={(e) => setEditLoan({ ...editLoan, phone: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="+998901234567"
              />
            </div>
            <Button
              onClick={handleEdit}
              className="w-full bg-yellow-600 hover:bg-yellow-700 transition-all duration-200 transform hover:scale-105"
            >
              Saqlash
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm({ open, loanId: null })}
        onConfirm={() => deleteConfirm.loanId && handleDelete(deleteConfirm.loanId)}
        title="Qarzni o'chirish"
        description="Bu qarzni o'chirishni xohlaysizmi? Bu amalni bekor qilib bo'lmaydi."
      />
    </div>
  )
}