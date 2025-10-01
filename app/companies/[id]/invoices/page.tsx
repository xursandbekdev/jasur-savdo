"use client"

import { Badge } from "@/components/ui/badge"
import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { ArrowLeft, Plus, Eye, Edit, Trash2, Calendar, FileText, Save, Package, Box, DollarSign, ShoppingBag, Percent, TrendingUp, Smartphone, Tablet, Monitor, ChevronDown, ChevronUp } from "lucide-react"
import { useAuth } from "@/context/authContext"
interface InvoiceProduct {
  id: number
  name: string
  packageCount: number
  packagesReceived: number
  unitPrice: number
  wholesalePrice: number
  totalValue: number
  sellingUnit?: number
  sellingWholesale?: number
  sellingBulkUnit?: number
  sellingBulkWholesale?: number
  sellingEventUnit?: number
  sellingEventWholesale?: number
  isNew?: boolean
}

interface Invoice {
  id: number
  date: string
  products: InvoiceProduct[]
  totalAmount: number
  supplier: string
}

const API_BASE = "https://adminapi.jasur-savdo.uz/api"


export default function InvoicesPage() {
  const router = useRouter()
  const params = useParams()
  const companyId = params.id as string
  const { token } = useAuth()
  const AUTH_TOKEN ="28|sJycJVoMsp3Mt3XyLbpg2rcyaqSsM7XH0Dpo4RUMc5ccdbb6"


  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<"add" | "edit">("add")
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; invoiceId: number | null }>({
    open: false,
    invoiceId: null,
  })

  const [newInvoice, setNewInvoice] = useState({
    date: "",
    supplier: "",
  })

  const [currentProducts, setCurrentProducts] = useState<InvoiceProduct[]>([])
  const [removedProducts, setRemovedProducts] = useState<number[]>([])
  const [newProduct, setNewProduct] = useState({
    name: "",
    packageCount: "",
    packagesReceived: "",
    unitPrice: "",
    wholesalePrice: "",
    sellingUnit: "",
    sellingWholesale: "",
    sellingBulkUnit: "",
    sellingBulkWholesale: "",
    sellingEventUnit: "",
    sellingEventWholesale: "",
  })
  const [editingProduct, setEditingProduct] = useState<InvoiceProduct | null>(null)

  const [expandedSellingPrices, setExpandedSellingPrices] = useState<Set<number>>(new Set())

  useEffect(() => {
    fetchInvoices()
  }, [companyId , token ])

  const fetchInvoices = async () => {
    
    try {
      const response = await fetch(`${API_BASE}/firms/${companyId}/orders`, {
        method: "GET", 
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
      });
            
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      console.log("Fetch respons:", data)
      const orders = data.orders || []
      const mappedInvoices = orders
        .filter((order: any) => !order.is_deleted)
        .map((order: any) => ({
          id: order.id,
          date: order.day,
          supplier: order.recorded_by,
          products: order.products ? order.products.map((p: any) => ({
            id: p.id,
            name: p.name,
            packageCount: parseInt(p.karobkadagi_soni) || 0,
            packagesReceived: parseInt(p.necha_karobka_kelgani) || 0,
            unitPrice: parseInt(p.kelgan_narxi_dona) || 0,
            wholesalePrice: parseInt(p.kelgan_narxi_blok) || 0,
            totalValue:
              (parseInt(p.necha_karobka_kelgani) || 0) *
              (parseInt(p.karobkadagi_soni) || 0) *
              (parseInt(p.kelgan_narxi_dona) || 0),
          })) : [],
          totalAmount: order.products ? order.products.reduce(
            (sum: number, p: any) =>
              sum +
              (parseInt(p.necha_karobka_kelgani) || 0) *
              (parseInt(p.karobkadagi_soni) || 0) *
              (parseInt(p.kelgan_narxi_dona) || 0),
            0,
          ) : 0,
        }))
      setInvoices(mappedInvoices)
    } catch (error) {
      console.error("Failed to fetch invoices:", error)
    }
  }

  const fetchSingleInvoice = async (invoiceId: number) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${invoiceId}`, {
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
      })
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      console.log("Single invoice response:", data)
      const order = data.order
      if (order && !order.is_deleted) {
        const mappedProducts = order.products ? order.products.map((p: any) => ({
          id: p.id,
          name: p.name,
          packageCount: parseInt(p.karobkadagi_soni) || 0,
          packagesReceived: parseInt(p.necha_karobka_kelgani) || 0,
          unitPrice: parseInt(p.kelgan_narxi_dona) || 0,
          wholesalePrice: parseInt(p.kelgan_narxi_blok) || 0,
          totalValue:
            (parseInt(p.necha_karobka_kelgani) || 0) *
            (parseInt(p.karobkadagi_soni) || 0) *
            (parseInt(p.kelgan_narxi_dona) || 0),
          sellingUnit: parseInt(p.sotish_narxi_dona) || 0,
          sellingWholesale: parseInt(p.sotish_narxi_blok) || 0,
          sellingBulkUnit: parseInt(p.sotish_narxi_optom_dona) || 0,
          sellingBulkWholesale: parseInt(p.sotish_narxi_optom_blok) || 0,
          sellingEventUnit: parseInt(p.sotish_narxi_toyga_dona) || 0,
          sellingEventWholesale: parseInt(p.sotish_narxi_toyga_blok) || 0,
        })) : []
        const totalAmount = order.products ? order.products.reduce(
          (sum: number, p: any) =>
            sum +
            (parseInt(p.necha_karobka_kelgani) || 0) *
            (parseInt(p.karobkadagi_soni) || 0) *
            (parseInt(p.kelgan_narxi_dona) || 0),
          0,
        ) : 0
        const invoice: Invoice = {
          id: order.id,
          date: order.day,
          supplier: order.recorded_by,
          products: mappedProducts,
          totalAmount,
        }
        return invoice
      }
      return null
    } catch (error) {
      console.error("Failed to fetch single invoice:", error)
      return null
    }
  }

  const addOrUpdateProduct = () => {
    if (
      newProduct.name &&
      newProduct.packageCount &&
      newProduct.packagesReceived &&
      newProduct.unitPrice &&
      newProduct.wholesalePrice
    ) {
      const packageCount = parseInt(newProduct.packageCount)
      const packagesReceived = parseInt(newProduct.packagesReceived)
      const unitPrice = parseInt(newProduct.unitPrice)
      const wholesalePrice = parseInt(newProduct.wholesalePrice)

      const product: InvoiceProduct = {
        id: editingProduct ? editingProduct.id : Date.now(),
        name: newProduct.name,
        packageCount,
        packagesReceived,
        unitPrice,
        wholesalePrice,
        totalValue: packagesReceived * packageCount * unitPrice,
        sellingUnit: parseInt(newProduct.sellingUnit) || 0,
        sellingWholesale: parseInt(newProduct.sellingWholesale) || 0,
        sellingBulkUnit: parseInt(newProduct.sellingBulkUnit) || 0,
        sellingBulkWholesale: parseInt(newProduct.sellingBulkWholesale) || 0,
        sellingEventUnit: parseInt(newProduct.sellingEventUnit) || 0,
        sellingEventWholesale: parseInt(newProduct.sellingEventWholesale) || 0,
        isNew: editingProduct ? editingProduct.isNew : true,
      }

      if (editingProduct) {
        setCurrentProducts(
          currentProducts.map((p) => (p.id === editingProduct.id ? product : p)),
        )
        setEditingProduct(null)
      } else {
        setCurrentProducts([...currentProducts, product])
      }

      setNewProduct({
        name: "",
        packageCount: "",
        packagesReceived: "",
        unitPrice: "",
        wholesalePrice: "",
        sellingUnit: "",
        sellingWholesale: "",
        sellingBulkUnit: "",
        sellingBulkWholesale: "",
        sellingEventUnit: "",
        sellingEventWholesale: "",
      })
    }
  }

  const startEditProduct = (product: InvoiceProduct) => {
    setEditingProduct(product)
    setNewProduct({
      name: product.name,
      packageCount: product.packageCount.toString(),
      packagesReceived: product.packagesReceived.toString(),
      unitPrice: product.unitPrice.toString(),
      wholesalePrice: product.wholesalePrice.toString(),
      sellingUnit: (product.sellingUnit || 0).toString(),
      sellingWholesale: (product.sellingWholesale || 0).toString(),
      sellingBulkUnit: (product.sellingBulkUnit || 0).toString(),
      sellingBulkWholesale: (product.sellingBulkWholesale || 0).toString(),
      sellingEventUnit: (product.sellingEventUnit || 0).toString(),
      sellingEventWholesale: (product.sellingEventWholesale || 0).toString(),
    })
  }

  const removeProduct = (productId: number) => {
    const productToRemove = currentProducts.find((p) => p.id === productId)
    if (productToRemove && !productToRemove.isNew) {
      setRemovedProducts([...removedProducts, productToRemove.id])
    }
    setCurrentProducts(currentProducts.filter((p) => p.id !== productId))
  }

  const handleSaveInvoice = async () => {
    if (newInvoice.date && currentProducts.length > 0) {
      let orderId = dialogMode === "edit" ? selectedInvoice?.id : undefined

      const orderData = {
        firm_id: parseInt(companyId),
        day: newInvoice.date,
        recorded_by: newInvoice.supplier,
      }

      try {
        if (dialogMode === "add") {
          const response = await fetch(`${API_BASE}/orders`, {
            method: "POST",
            body: JSON.stringify(orderData),
            headers:{
              accept: "application/json",
              Authorization: `Bearer ${AUTH_TOKEN}`,
              "Content-Type": "application/json",
            }
          })
          if (!response.ok) {
            throw new Error(`POST error! status: ${response.status}`)
          }
          const data = await response.json()
          orderId = data.order ? data.order.id : data.id
          console.log("Created order:", data)
        } else if (dialogMode === "edit" && orderId) {
          const response = await fetch(`${API_BASE}/orders/${orderId}`, {
            method: "PUT",
            headers: {
              accept: "application/json",
              Authorization: `Bearer ${AUTH_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              day: newInvoice.date,
              recorded_by: newInvoice.supplier,
            }),
          })
          if (!response.ok) {
            throw new Error(`PUT error! status: ${response.status}`)
          }

          // Handle removed products
          for (const removedId of removedProducts) {
            const delResponse = await fetch(`${API_BASE}/products/${removedId}`, {
              method: "DELETE",
              headers: {
                accept: "application/json",
                Authorization: `Bearer ${AUTH_TOKEN}`,
                "Content-Type": "application/json",
              },
            })
            if (!delResponse.ok) {
              console.error(`Failed to delete product ${removedId}: ${delResponse.status}`)
            }
          }
        }

        // Handle products
        for (const product of currentProducts) {
          const productData = {
            order_id: orderId,
            name: product.name,
            karobkadagi_soni: product.packageCount.toString(),
            necha_karobka_kelgani: product.packagesReceived.toString(),
            kelgan_narxi_dona: product.unitPrice.toString(),
            kelgan_narxi_blok: product.wholesalePrice.toString(),
            sotish_narxi_dona: product.sellingUnit?.toString() || "0",
            sotish_narxi_blok: product.sellingWholesale?.toString() || "0",
            sotish_narxi_optom_dona: product.sellingBulkUnit?.toString() || "0",
            sotish_narxi_optom_blok: product.sellingBulkWholesale?.toString() || "0",
            sotish_narxi_toyga_dona: product.sellingEventUnit?.toString() || "0",
            sotish_narxi_toyga_blok: product.sellingEventWholesale?.toString() || "0",
          }

          let productResponse
          if (product.isNew) {
            productResponse = await fetch(`${API_BASE}/products`, {
              method: "POST",
              headers: {
                accept: "application/json",
                Authorization: `Bearer ${AUTH_TOKEN}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(productData),
            })
          } else {
            productResponse = await fetch(`${API_BASE}/products/${product.id}`, {
              method: "PUT",
              headers: {
                accept: "application/json",
                Authorization: `Bearer ${AUTH_TOKEN}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(productData),
            })
          }
          if (!productResponse.ok) {
            console.error(`Failed to save product ${product.id}: ${productResponse.status}`)
          }
        }

        setNewInvoice({ date: "", supplier: "" })
        setCurrentProducts([])
        setRemovedProducts([])
        setIsDialogOpen(false)
        setEditingProduct(null)
        fetchInvoices()
      } catch (error) {
        console.error("Failed to save invoice:", error)
      }
    }
  }

  const handleDelete = async (invoiceId: number) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${invoiceId}`, {
        method: "DELETE",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
      })
      if (!response.ok) {
        throw new Error(`DELETE error! status: ${response.status}`)
      }
      setDeleteConfirm({ open: false, invoiceId: null })
      fetchInvoices()
    } catch (error) {
      console.error("Failed to delete invoice:", error)
    }
  }

  const openAddDialog = () => {
    setDialogMode("add")
    setNewInvoice({ date: "", supplier: "" })
    setCurrentProducts([])
    setRemovedProducts([])
    setEditingProduct(null)
    setIsDialogOpen(true)
  }

  const openEditDialog = (invoice: Invoice) => {
    setSelectedInvoice(invoice)
    setDialogMode("edit")
    setNewInvoice({ date: invoice.date, supplier: invoice.supplier })
    setCurrentProducts(invoice.products.map((p) => ({ ...p, isNew: false })))
    setRemovedProducts([])
    setEditingProduct(null)
    setIsDialogOpen(true)
  }

  const openViewDialog = async (invoiceId: number) => {
    const invoice = await fetchSingleInvoice(invoiceId)
    if (invoice) {
      setSelectedInvoice(invoice)
      setExpandedSellingPrices(new Set()) // Reset expanded states
      setIsViewDialogOpen(true)
    }
  }

  const toggleSellingPrices = (productId: number) => {
    const newSet = new Set(expandedSellingPrices)
    if (newSet.has(productId)) {
      newSet.delete(productId)
    } else {
      newSet.add(productId)
    }
    setExpandedSellingPrices(newSet)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("uz-UZ").format(amount) + ""
  }

  const groupedInvoices = invoices.reduce(
    (acc, invoice) => {
      if (!acc[invoice.date]) {
        acc[invoice.date] = []
      }
      acc[invoice.date].push(invoice)
      return acc
    },
    {} as Record<string, Invoice[]>,
  )

  const InvoiceCard = ({ date, invoices: dateInvoices }: { date: string; invoices: Invoice[] }) => (
    <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300 transform hover:scale-[1.02] animate-in fade-in-0">
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              <h3 className="font-bold text-foreground text-lg">{date}</h3>
            </div>
            <Badge variant="outline" className="text-xs">
              {dateInvoices.length} ta Nakladnoy
            </Badge>
          </div>

          <div className="space-y-2">
            {dateInvoices.map((invoice) => (
              <div key={invoice.id} className="p-3 bg-accent/20 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-foreground">Nakladnoy #{invoice.id}</p>
                    <p className="text-sm text-muted-foreground">{invoice.supplier}</p>
                  </div>
                  <p className="text-sm font-bold text-green-500">{formatCurrency(invoice.totalAmount)}</p>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openViewDialog(invoice.id)}
                    className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200 flex-1"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Ko'rish
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEditDialog(invoice)}
                    className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteConfirm({ open: true, invoiceId: invoice.id })}
                    className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const MobileInvoiceList = () => (
    <div className="space-y-4">
      {Object.entries(groupedInvoices).map(([date, dateInvoices]) => (
        <InvoiceCard key={date} date={date} invoices={dateInvoices} />
      ))}
    </div>
  )

  const TabletDesktopInvoiceList = () => (
    <Card className="bg-card/50 border-border backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-foreground flex items-center">
          <FileText className="w-5 h-5 mr-2" />
          Nakladnoylar ro'yxati
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="text-muted-foreground">Sana</TableHead>
                <TableHead className="text-muted-foreground">Kim yozdi</TableHead>
                {/* <TableHead className="text-muted-foreground">Jami summa</TableHead> */}
                <TableHead className="text-muted-foreground">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow
                  key={invoice.id}
                  className="border-border hover:bg-accent/50 transition-colors duration-200"
                >
                  <TableCell className="text-foreground font-medium">{invoice.date}</TableCell>
                  <TableCell className="text-foreground">{invoice.supplier}</TableCell>
                  {/* <TableCell className="text-foreground font-bold text-green-600">{formatCurrency(invoice.totalAmount)}</TableCell> */}
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openViewDialog(invoice.id)}
                        className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditDialog(invoice)}
                        className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteConfirm({ open: true, invoiceId: invoice.id })}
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
        </div>
      </CardContent>
    </Card>
  )

  const ResponsiveInvoiceList = () => (
    <>
      <div className="block md:hidden">
        <MobileInvoiceList />
      </div>
      <div className="hidden md:block">
        <TabletDesktopInvoiceList />
      </div>
    </>
  )

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500 p-4 md:p-0">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-4 w-full lg:w-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Orqaga
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Nakladnoylar</h1>
            <p className="text-muted-foreground mt-1 text-sm">Firma #{companyId} Nakladnoylari</p>
          </div>
        </div>

        <Button
          onClick={openAddDialog}
          className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg w-full lg:w-auto flex items-center justify-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Yangi Nakladnoy
        </Button>
      </div>

      <ResponsiveInvoiceList />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300 p-0">
          <DialogHeader className="p-4 md:p-6 border-b border-border">
            <DialogTitle className="text-xl md:text-2xl font-bold">{dialogMode === "add" ? "Yangi Nakladnoy yaratish" : "Nakladnoyni tahrirlash"}</DialogTitle>
          </DialogHeader>
          <div className="p-4 md:p-6 space-y-6 md:space-y-8">
            {/* Basic Info Section */}
            <div className="bg-accent/10 rounded-lg p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center"><Calendar className="w-5 h-5 mr-2 text-blue-500" /> Asosiy ma'lumotlar</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div className="space-y-2">
                  <Label htmlFor="invoiceDate" className="text-sm font-medium text-muted-foreground">
                    Sana <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="invoiceDate"
                      type="date"
                      value={newInvoice.date}
                      onChange={(e) => setNewInvoice({ ...newInvoice, date: e.target.value })}
                      className="pl-10 bg-background border-border focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 h-12"
                    />
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supplier" className="text-sm font-medium text-muted-foreground">
                    Kim yozdi <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="supplier"
                    value={newInvoice.supplier}
                    onChange={(e) => setNewInvoice({ ...newInvoice, supplier: e.target.value })}
                    className="bg-background border-border focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 h-12"
                    placeholder="Yozgan inson nomi"
                  />
                </div>
              </div>
            </div>

            {/* Product Addition Section */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-foreground flex items-center"><Package className="w-5 h-5 mr-2 text-green-500" /> Mahsulot qo'shish</h3>

              {/* Improved Form Layout - Mobile Stacked, Desktop Side-by-Side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                {/* Left Column: Basic Product Info */}
                <div className="space-y-4 md:space-y-6">
                  <div className="bg-accent/5 rounded-lg p-3 md:p-4">
                    <h4 className="font-medium mb-3 md:mb-4 flex items-center text-muted-foreground text-sm md:text-base"><Box className="w-4 h-4 mr-2" /> Asosiy ma'lumotlar</h4>
                    <div className="space-y-3 md:space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="productName" className="text-sm font-medium text-muted-foreground">
                          Mahsulot nomi <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="productName"
                          value={newProduct.name}
                          onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                          className="bg-background border-border focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 h-12"
                          placeholder="Mahsulot nomi kiriting"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3 md:gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="packageCount" className="text-sm font-medium text-muted-foreground">
                            Karobki soni <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="packageCount"
                            type="number"
                            min="0"
                            value={newProduct.packageCount}
                            onChange={(e) => setNewProduct({ ...newProduct, packageCount: e.target.value })}
                            className="bg-background border-border focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 h-12 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="packagesReceived" className="text-sm font-medium text-muted-foreground">
                            Kelgan karobkalar <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="packagesReceived"
                            type="number"
                            min="0"
                            value={newProduct.packagesReceived}
                            onChange={(e) => setNewProduct({ ...newProduct, packagesReceived: e.target.value })}
                            className="bg-background border-border focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 h-12 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-accent/5 rounded-lg p-3 md:p-4">
                    <h4 className="font-medium mb-3 md:mb-4 flex items-center text-muted-foreground text-sm md:text-base"><DollarSign className="w-4 h-4 mr-2" /> Kelgan narxlar</h4>
                    <div className="grid grid-cols-2 gap-3 md:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="unitPrice" className="text-sm font-medium text-muted-foreground">
                          Dona <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <Input
                            id="unitPrice"
                            type="number"
                            min="0"
                            value={newProduct.unitPrice}
                            onChange={(e) => setNewProduct({ ...newProduct, unitPrice: e.target.value })}
                            className="bg-background border-border focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 h-12 text-right pr-8"
                            placeholder="0"
                          />
                          {/* <span className="text-xs text-muted-foreground absolute right-3 top-1/2 transform -translate-y-1/2">so'm</span> */}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="wholesalePrice" className="text-sm font-medium text-muted-foreground">
                          Blok <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <Input
                            id="wholesalePrice"
                            type="number"
                            min="0"
                            value={newProduct.wholesalePrice}
                            onChange={(e) => setNewProduct({ ...newProduct, wholesalePrice: e.target.value })}
                            className="bg-background border-border focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 h-12 text-right pr-8"
                            placeholder="0"
                          />
                          {/* <span className="text-xs text-muted-foreground absolute right-3 top-1/2 transform -translate-y-1/2">so'm</span> */}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Selling Prices - Hidden on Mobile, Full on Tablet+ */}
                <div className="hidden md:block space-y-6">
                  <div className="bg-accent/5 rounded-lg p-4">
                    <h4 className="font-medium mb-4 flex items-center text-muted-foreground"><ShoppingBag className="w-4 h-4 mr-2" /> Sotish narxlari</h4>
                    <div className="space-y-3">
                      {[
                        { key: 'sellingUnit', label: 'Oddiy dona', },
                        { key: 'sellingWholesale', label: 'Oddiy blok', },
                        { key: 'sellingBulkUnit', label: 'Optom dona', },
                        { key: 'sellingBulkWholesale', label: 'Optom blok', },
                        { key: 'sellingEventUnit', label: "To'yga dona", },
                        { key: 'sellingEventWholesale', label: "To'yga blok", },
                      ].map(({ key, label }) => (
                        <div key={key} className="space-y-1">
                          <Label htmlFor={key} className="text-xs font-medium text-muted-foreground flex items-center">
                            {label}
                          </Label>
                          <div className="relative">
                            <Input
                              id={key}
                              type="number"
                              min="0"
                              value={newProduct[key as keyof typeof newProduct] as string}
                              onChange={(e) => setNewProduct({ ...newProduct, [key]: e.target.value })}
                              className="bg-background border-border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 h-10 text-right pr-6 text-sm pl-6"
                              placeholder="0"
                            />
                            {/* <span className="text-xs text-muted-foreground absolute right-2 top-1/2 transform -translate-y-1/2">so'm</span> */}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Selling Prices - Accordion or Collapsible */}
              <div className="md:hidden space-y-4">
                <div className="bg-accent/5 rounded-lg p-4">
                  <h4 className="font-medium mb-4 flex items-center text-muted-foreground"><ShoppingBag className="w-4 h-4 mr-2" /> Sotish narxlari</h4>
                  <div className="space-y-3">
                    {[
                      { key: 'sellingUnit', label: 'Oddiy dona', icon: 'D' },
                      { key: 'sellingWholesale', label: 'Oddiy blok', icon: 'B' },
                      { key: 'sellingBulkUnit', label: 'Optom dona', icon: 'O-D' },
                      { key: 'sellingBulkWholesale', label: 'Optom blok', icon: 'O-B' },
                      { key: 'sellingEventUnit', label: "To'yga dona", icon: 'T-D' },
                      { key: 'sellingEventWholesale', label: "To'yga blok", icon: 'T-B' },
                    ].map(({ key, label, icon }) => (
                      <div key={key} className="space-y-1">
                        <Label htmlFor={key} className="text-xs font-medium text-muted-foreground flex items-center">
                          <span className="w-3 h-3 bg-blue-500 text-white text-[10px] rounded flex items-center justify-center mr-1">{icon}</span>
                          {label}
                        </Label>
                        <div className="relative">
                          <Input
                            id={key}
                            type="number"
                            min="0"
                            value={newProduct[key as keyof typeof newProduct] as string}
                            onChange={(e) => setNewProduct({ ...newProduct, [key]: e.target.value })}
                            className="bg-background border-border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 h-10 text-right pr-6 text-sm w-full"
                            placeholder="0"
                          />
                          {/* <span className="text-xs text-muted-foreground absolute right-2 top-1/2 transform -translate-y-1/2">so'm</span> */}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Add Button */}
              <div className="flex justify-center">
                <Button
                  onClick={addOrUpdateProduct}
                  className="w-full max-w-md bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg h-12 font-medium"
                  disabled={!newProduct.name || !newProduct.packageCount || !newProduct.packagesReceived || !newProduct.unitPrice || !newProduct.wholesalePrice}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {editingProduct ? "Mahsulotni yangilash" : "Mahsulot qo'shish"}
                </Button>
              </div>
            </div>

            {/* Products List Section - Responsive Table with Cards on Mobile */}
            {currentProducts.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center"><FileText className="w-5 h-5 mr-2 text-blue-500" /> Qo'shilgan mahsulotlar ({currentProducts.length} ta)</h3>

                {/* Mobile: Cards */}
                <div className="md:hidden space-y-3">
                  {currentProducts.map((product) => (
                    <Card key={product.id} className="bg-background border-border">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium text-foreground">{product.name}</h4>
                            <p className="text-sm text-muted-foreground">Karobki: {product.packageCount} | Kelgan: {product.packagesReceived}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium">Dona: {formatCurrency(product.unitPrice)}</p>
                            <p className="text-sm font-medium">Blok: {formatCurrency(product.wholesalePrice)}</p>
                            {/* <p className="text-sm font-bold text-green-600">Jami: {formatCurrency(product.totalValue)}</p> */}
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditProduct(product)}
                            className="h-8 w-8 p-0 text-yellow-600 hover:bg-yellow-500/10"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeProduct(product.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Tablet/Desktop: Table */}
                <div className="hidden md:block">
                  <div className="overflow-x-12 rounded-lg border border-border ">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-accent/20">
                          <TableHead className="text-muted-foreground font-medium">Mahsulot</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Karobki</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Kelgan</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Dona narxi</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Blok narxi</TableHead>
                          {/* <TableHead className="text-muted-foreground font-medium">Jami</TableHead> */}
                          <TableHead className="w-24 text-muted-foreground font-medium">Amallar</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentProducts.map((product) => (
                          <TableRow key={product.id} className="hover:bg-accent/30 transition-colors duration-200 border-b border-border/50">
                            <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                            <TableCell className="text-foreground text-center">{product.packageCount}</TableCell>
                            <TableCell className="text-foreground text-center">{product.packagesReceived}</TableCell>
                            <TableCell className="text-foreground text-right">{formatCurrency(product.unitPrice)}</TableCell>
                            <TableCell className="text-foreground text-right">{formatCurrency(product.wholesalePrice)}</TableCell>
                            {/* <TableCell className="text-foreground font-semibold text-right text-green-600">
                              {formatCurrency(product.totalValue)}
                            </TableCell> */}
                            <TableCell className="text-right">
                              <div className="flex justify-end space-x-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => startEditProduct(product)}
                                  className="h-8 w-8 p-0 text-yellow-600 hover:bg-yellow-500/10 hover:text-yellow-500 transition-all duration-200"
                                  title="Tahrirlash"
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => removeProduct(product.id)}
                                  className="h-8 w-8 p-0 text-red-600 hover:bg-red-500/10 hover:text-red-500 transition-all duration-200"
                                  title="O'chirish"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* <div className="bg-green-50 rounded-lg p-3 md:p-4 border border-green-200"> */}
                {/* <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Umumiy jami:</span>
                    <span className="text-lg md:text-xl font-bold text-green-700">
                      {formatCurrency(currentProducts.reduce((sum, product) => sum + product.totalValue, 0))}
                    </span>
                  </div> */}
                {/* </div> */}
              </div>
            )}

            {/* Save Button */}
            <div className="pt-4 border-t border-border">
              <Button
                onClick={handleSaveInvoice}
                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg h-12 font-medium text-base md:text-lg"
                disabled={currentProducts.length === 0 || !newInvoice.date || !newInvoice.supplier}
              >
                <Save className="w-4 md:w-5 h-4 md:h-5 mr-2" />
                {dialogMode === "add" ? "Yangi Nakladnoyni saqlash" : "O'zgarishlarni saqlash"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300 p-0">
          <DialogHeader className="p-4 md:p-6 border-b border-border">
            <DialogTitle className="text-xl md:text-2xl font-bold">Nakladnoy tafsilotlari #{selectedInvoice?.id}</DialogTitle>
          </DialogHeader>
          <div className="p-4 md:p-6 space-y-6 md:space-y-8">
            {selectedInvoice && (
              <>
                {/* Basic Info Section */}
                <div className="bg-accent/10 rounded-lg p-4 md:p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center"><Calendar className="w-5 h-5 mr-2 text-blue-500" /> Asosiy ma'lumotlar</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Sana</Label>
                      <p className="text-foreground font-medium">{selectedInvoice.date}</p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Yozgan shaxs</Label>
                      <p className="text-foreground">{selectedInvoice.supplier}</p>
                    </div>
                    {/* <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Jami summa</Label>
                      <p className="text-foreground font-bold text-green-600">{formatCurrency(selectedInvoice.totalAmount)}</p>
                    </div> */}
                  </div>
                </div>

                {/* Products Details */}
                {selectedInvoice.products.length > 0 ? (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground flex items-center"><Package className="w-5 h-5 mr-2 text-green-500" /> Mahsulotlar tafsilotlari ({selectedInvoice.products.length} ta)</h3>

                    {/* Mobile: Cards for Basic Info */}
                    <div className="md:hidden space-y-3">
                      {selectedInvoice.products.map((product) => (
                        <Card key={product.id} className="bg-background border-border">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium text-foreground">{product.name}</h4>
                                <p className="text-sm text-muted-foreground">Karobki: {product.packageCount} | Kelgan: {product.packagesReceived}</p>
                              </div>
                              {/* <div className="text-right">
                                <p className="text-sm font-medium">Dona: {formatCurrency(product.unitPrice)}</p>
                                <p className="text-sm font-medium">Blok: {formatCurrency(product.wholesalePrice)}</p>
                                <p className="text-sm font-bold text-green-600">Jami: {formatCurrency(product.totalValue)}</p>
                              </div> */}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    {/* Tablet/Desktop: Table for Basic Info with Dropdown for Selling Prices */}
                    <div className="hidden md:block">
                      <div className="overflow-x-auto rounded-lg border border-border">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-accent/20">
                              <TableHead className="text-muted-foreground font-medium">Mahsulot</TableHead>
                              <TableHead className="text-muted-foreground font-medium w-20">Karobki</TableHead>
                              <TableHead className="text-muted-foreground font-medium w-20">Kelgan</TableHead>
                              <TableHead className="text-muted-foreground font-medium w-16">Dona narxi</TableHead>
                              <TableHead className="text-muted-foreground font-medium w-16">Blok narxi</TableHead>
                              {/* <TableHead className="text-muted-foreground font-medium w-32">Jami</TableHead> */}
                              <TableHead className="text-muted-foreground font-medium w-16">Sotish narxlari</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedInvoice.products.map((product) => (
                              <TableRow key={product.id} className="border-b border-border/50">
                                <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                                <TableCell className="text-foreground text-center">{product.packageCount}</TableCell>
                                <TableCell className="text-foreground text-center">{product.packagesReceived}</TableCell>
                                <TableCell className="text-foreground text-right">{formatCurrency(product.unitPrice)}</TableCell>
                                <TableCell className="text-foreground text-right">{formatCurrency(product.wholesalePrice)}</TableCell>
                                {/* <TableCell className="text-foreground font-semibold text-right text-green-600">
                                  {formatCurrency(product.totalValue)}
                                </TableCell> */}
                                <TableCell>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleSellingPrices(product.id)}
                                    className="w-full justify-start text-left hover:bg-accent/50 transition-colors"
                                  >
                                    {expandedSellingPrices.has(product.id) ? <ChevronUp className="w-4 h-4 mr-2" /> : <ChevronDown className="w-4 h-4 mr-2" />}
                                    Sotish narxlari
                                  </Button>
                                  {expandedSellingPrices.has(product.id) && (
                                    <div className="mt-2 space-y-1 bg-accent/20 p-2 rounded-md">
                                      {[
                                        { label: 'Oddiy dona', value: product.sellingUnit, color: 'blue' },
                                        { label: 'Oddiy blok', value: product.sellingWholesale, color: 'blue' },
                                        { label: 'Optom dona', value: product.sellingBulkUnit, color: 'purple' },
                                        { label: 'Optom blok', value: product.sellingBulkWholesale, color: 'purple' },
                                        { label: "To'yga dona", value: product.sellingEventUnit, color: 'green' },
                                        { label: "To'yga blok", value: product.sellingEventWholesale, color: 'green' },
                                      ].map(({ label, value, color }) => (
                                        <div key={label} className="flex justify-between items-center text-xs">
                                          <span className="text-muted-foreground">{label}:</span>
                                          <span className={`font-medium text-${color}-600`}>{formatCurrency(value || 0)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Mobile: Cards with Dropdown for Selling Prices */}
                    <div className="md:hidden space-y-3">
                      {selectedInvoice.products.map((product) => (
                        <Card key={product.id} className="bg-background border-border hover:bg-accent/30 transition-colors">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium text-foreground">{product.name}</h4>
                                <p className="text-sm text-muted-foreground">Karobki: {product.packageCount} | Kelgan: {product.packagesReceived}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-medium">Dona: {formatCurrency(product.unitPrice)}</p>
                                <p className="text-sm font-medium">Blok: {formatCurrency(product.wholesalePrice)}</p>
                                {/* <p className="text-sm font-bold text-green-600">Jami: {formatCurrency(product.totalValue)}</p> */}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleSellingPrices(product.id)}
                              className="w-full justify-start text-left hover:bg-accent/50 transition-colors mt-2"
                            >
                              {expandedSellingPrices.has(product.id) ? <ChevronUp className="w-4 h-4 mr-2" /> : <ChevronDown className="w-4 h-4 mr-2" />}
                              Sotish narxlari ko'rsatish
                            </Button>
                            {expandedSellingPrices.has(product.id) && (
                              <div className="mt-2 space-y-1 bg-accent/20 p-3 rounded-md">
                                {[
                                  { label: 'Oddiy dona', value: product.sellingUnit, color: 'blue' },
                                  { label: 'Oddiy blok', value: product.sellingWholesale, color: 'blue' },
                                  { label: 'Optom dona', value: product.sellingBulkUnit, color: 'purple' },
                                  { label: 'Optom blok', value: product.sellingBulkWholesale, color: 'purple' },
                                  { label: "To'yga dona", value: product.sellingEventUnit, color: 'green' },
                                  { label: "To'yga blok", value: product.sellingEventWholesale, color: 'green' },
                                ].map(({ label, value, color }) => (
                                  <div key={label} className="flex justify-between items-center text-xs">
                                    <span className="text-muted-foreground">{label}:</span>
                                    <span className={`font-medium text-${color}-600`}>{formatCurrency(value || 0)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">Bu Nakladnoyda mahsulotlar mavjud emas</p>
                  </div>
                )}

                {/* Total Summary */}
                {/* <div className="bg-green-50 rounded-lg p-4 md:p-6 border border-green-200"> */}
                {/* <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="text-sm text-muted-foreground">Umumiy jami summa (kelgan narx bo'yicha):</div>
                    <div className="text-xl md:text-2xl font-bold text-green-700">
                      {formatCurrency(selectedInvoice.totalAmount)}
                    </div>
                  </div> */}
                {/* </div> */}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm({ open, invoiceId: null })}
        onConfirm={() => deleteConfirm.invoiceId && handleDelete(deleteConfirm.invoiceId)}
        title="Nakladnoyni o'chirish"
        description="Bu Nakladnoyni o'chirishni xohlaysizmi? Bu amalni bekor qilib bo'lmaydi."
      />
    </div>
  )
}
// "use client"

// import { Badge } from "@/components/ui/badge"
// import { useState, useEffect } from "react"
// import { useRouter, useParams } from "next/navigation"
// import { Button } from "@/components/ui/button"
// import { Input } from "@/components/ui/input"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
// import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
// import { Label } from "@/components/ui/label"
// import { ConfirmDialog } from "@/components/ui/confirm-dialog"
// import { ArrowLeft, Plus, Eye, Edit, Trash2, Calendar, FileText, Save, Package, Box, DollarSign, ShoppingBag, ChevronDown, ChevronUp } from "lucide-react"
// import { useAuth } from "@/context/authContext"

// interface InvoiceProduct {
//   id: number
//   name: string
//   packageCount: number
//   packagesReceived: number
//   unitPrice: number
//   wholesalePrice: number
//   totalValue: number
//   sellingUnit?: number
//   sellingWholesale?: number
//   sellingBulkUnit?: number
//   sellingBulkWholesale?: number
//   sellingEventUnit?: number
//   sellingEventWholesale?: number
//   isNew?: boolean
// }

// interface Invoice {
//   id: number
//   date: string
//   products: InvoiceProduct[]
//   totalAmount: number
//   supplier: string
// }

// const API_BASE = "https://adminapi.jasur-savdo.uz/api"

// export default function InvoicesPage() {
//   const router = useRouter()
//   const params = useParams()
//   const companyId = params.id as string
//   const { token } = useAuth()

//   const [invoices, setInvoices] = useState<Invoice[]>([])
//   const [isDialogOpen, setIsDialogOpen] = useState(false)
//   const [dialogMode, setDialogMode] = useState<"add" | "edit">("add")
//   const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
//   const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
//   const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; invoiceId: number | null }>({
//     open: false,
//     invoiceId: null,
//   })

//   const [newInvoice, setNewInvoice] = useState({
//     date: "",
//     supplier: "",
//   })

//   const [currentProducts, setCurrentProducts] = useState<InvoiceProduct[]>([])
//   const [removedProducts, setRemovedProducts] = useState<number[]>([])
//   const [newProduct, setNewProduct] = useState({
//     name: "",
//     packageCount: "",
//     packagesReceived: "",
//     unitPrice: "",
//     wholesalePrice: "",
//     sellingUnit: "",
//     sellingWholesale: "",
//     sellingBulkUnit: "",
//     sellingBulkWholesale: "",
//     sellingEventUnit: "",
//     sellingEventWholesale: "",
//   })
//   const [editingProduct, setEditingProduct] = useState<InvoiceProduct | null>(null)
//   const [expandedSellingPrices, setExpandedSellingPrices] = useState<Set<number>>(new Set())
//   const [isLoading, setIsLoading] = useState(true)

//   useEffect(() => {
//     if (token && companyId) {
//       fetchInvoices()
//     }
//   }, [companyId, token])

//   const fetchInvoices = async () => {
//     if (!token) {
//       console.error("Token mavjud emas")
//       return
//     }

//     setIsLoading(true)
//     try {
//       const headers = {
//         accept: "application/json",
//         Authorization: `Bearer ${token}`,
//         "Content-Type": "application/json",
//       }

//       const response = await fetch(`${API_BASE}/firms/${companyId}/orders`, { headers })
      
//       if (response.status === 401) {
//         console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//         return
//       }

//       if (!response.ok) {
//         throw new Error(`HTTP error! status: ${response.status}`)
//       }

//       const data = await response.json()
//       console.log("Fetch response:", data)
      
//       const orders = data.orders || []
//       const mappedInvoices = orders
//         .filter((order: any) => !order.is_deleted)
//         .map((order: any) => ({
//           id: order.id,
//           date: order.day,
//           supplier: order.recorded_by,
//           products: order.products ? order.products.map((p: any) => ({
//             id: p.id,
//             name: p.name,
//             packageCount: parseInt(p.karobkadagi_soni) || 0,
//             packagesReceived: parseInt(p.necha_karobka_kelgani) || 0,
//             unitPrice: parseInt(p.kelgan_narxi_dona) || 0,
//             wholesalePrice: parseInt(p.kelgan_narxi_blok) || 0,
//             totalValue:
//               (parseInt(p.necha_karobka_kelgani) || 0) *
//               (parseInt(p.karobkadagi_soni) || 0) *
//               (parseInt(p.kelgan_narxi_dona) || 0),
//           })) : [],
//           totalAmount: order.products ? order.products.reduce(
//             (sum: number, p: any) =>
//               sum +
//               (parseInt(p.necha_karobka_kelgani) || 0) *
//               (parseInt(p.karobkadagi_soni) || 0) *
//               (parseInt(p.kelgan_narxi_dona) || 0),
//             0,
//           ) : 0,
//         }))
      
//       setInvoices(mappedInvoices)
//     } catch (error) {
//       console.error("Failed to fetch invoices:", error)
//     } finally {
//       setIsLoading(false)
//     }
//   }

//   const fetchSingleInvoice = async (invoiceId: number) => {
//     if (!token) {
//       console.error("Token mavjud emas")
//       return null
//     }

//     try {
//       const headers = {
//         accept: "application/json",
//         Authorization: `Bearer ${token}`,
//         "Content-Type": "application/json",
//       }

//       const response = await fetch(`${API_BASE}/orders/${invoiceId}`, { headers })
      
//       if (response.status === 401) {
//         console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//         return null
//       }

//       if (!response.ok) {
//         throw new Error(`HTTP error! status: ${response.status}`)
//       }

//       const data = await response.json()
//       console.log("Single invoice response:", data)
      
//       const order = data.order
//       if (order && !order.is_deleted) {
//         const mappedProducts = order.products ? order.products.map((p: any) => ({
//           id: p.id,
//           name: p.name,
//           packageCount: parseInt(p.karobkadagi_soni) || 0,
//           packagesReceived: parseInt(p.necha_karobka_kelgani) || 0,
//           unitPrice: parseInt(p.kelgan_narxi_dona) || 0,
//           wholesalePrice: parseInt(p.kelgan_narxi_blok) || 0,
//           totalValue:
//             (parseInt(p.necha_karobka_kelgani) || 0) *
//             (parseInt(p.karobkadagi_soni) || 0) *
//             (parseInt(p.kelgan_narxi_dona) || 0),
//           sellingUnit: parseInt(p.sotish_narxi_dona) || 0,
//           sellingWholesale: parseInt(p.sotish_narxi_blok) || 0,
//           sellingBulkUnit: parseInt(p.sotish_narxi_optom_dona) || 0,
//           sellingBulkWholesale: parseInt(p.sotish_narxi_optom_blok) || 0,
//           sellingEventUnit: parseInt(p.sotish_narxi_toyga_dona) || 0,
//           sellingEventWholesale: parseInt(p.sotish_narxi_toyga_blok) || 0,
//         })) : []
        
//         const totalAmount = order.products ? order.products.reduce(
//           (sum: number, p: any) =>
//             sum +
//             (parseInt(p.necha_karobka_kelgani) || 0) *
//             (parseInt(p.karobkadagi_soni) || 0) *
//             (parseInt(p.kelgan_narxi_dona) || 0),
//           0,
//         ) : 0
        
//         const invoice: Invoice = {
//           id: order.id,
//           date: order.day,
//           supplier: order.recorded_by,
//           products: mappedProducts,
//           totalAmount,
//         }
//         return invoice
//       }
//       return null
//     } catch (error) {
//       console.error("Failed to fetch single invoice:", error)
//       return null
//     }
//   }

//   const addOrUpdateProduct = () => {
//     if (
//       newProduct.name &&
//       newProduct.packageCount &&
//       newProduct.packagesReceived &&
//       newProduct.unitPrice &&
//       newProduct.wholesalePrice
//     ) {
//       const packageCount = parseInt(newProduct.packageCount)
//       const packagesReceived = parseInt(newProduct.packagesReceived)
//       const unitPrice = parseInt(newProduct.unitPrice)
//       const wholesalePrice = parseInt(newProduct.wholesalePrice)

//       const product: InvoiceProduct = {
//         id: editingProduct ? editingProduct.id : Date.now(),
//         name: newProduct.name,
//         packageCount,
//         packagesReceived,
//         unitPrice,
//         wholesalePrice,
//         totalValue: packagesReceived * packageCount * unitPrice,
//         sellingUnit: parseInt(newProduct.sellingUnit) || 0,
//         sellingWholesale: parseInt(newProduct.sellingWholesale) || 0,
//         sellingBulkUnit: parseInt(newProduct.sellingBulkUnit) || 0,
//         sellingBulkWholesale: parseInt(newProduct.sellingBulkWholesale) || 0,
//         sellingEventUnit: parseInt(newProduct.sellingEventUnit) || 0,
//         sellingEventWholesale: parseInt(newProduct.sellingEventWholesale) || 0,
//         isNew: editingProduct ? editingProduct.isNew : true,
//       }

//       if (editingProduct) {
//         setCurrentProducts(
//           currentProducts.map((p) => (p.id === editingProduct.id ? product : p)),
//         )
//         setEditingProduct(null)
//       } else {
//         setCurrentProducts([...currentProducts, product])
//       }

//       setNewProduct({
//         name: "",
//         packageCount: "",
//         packagesReceived: "",
//         unitPrice: "",
//         wholesalePrice: "",
//         sellingUnit: "",
//         sellingWholesale: "",
//         sellingBulkUnit: "",
//         sellingBulkWholesale: "",
//         sellingEventUnit: "",
//         sellingEventWholesale: "",
//       })
//     }
//   }

//   const startEditProduct = (product: InvoiceProduct) => {
//     setEditingProduct(product)
//     setNewProduct({
//       name: product.name,
//       packageCount: product.packageCount.toString(),
//       packagesReceived: product.packagesReceived.toString(),
//       unitPrice: product.unitPrice.toString(),
//       wholesalePrice: product.wholesalePrice.toString(),
//       sellingUnit: (product.sellingUnit || 0).toString(),
//       sellingWholesale: (product.sellingWholesale || 0).toString(),
//       sellingBulkUnit: (product.sellingBulkUnit || 0).toString(),
//       sellingBulkWholesale: (product.sellingBulkWholesale || 0).toString(),
//       sellingEventUnit: (product.sellingEventUnit || 0).toString(),
//       sellingEventWholesale: (product.sellingEventWholesale || 0).toString(),
//     })
//   }

//   const removeProduct = (productId: number) => {
//     const productToRemove = currentProducts.find((p) => p.id === productId)
//     if (productToRemove && !productToRemove.isNew) {
//       setRemovedProducts([...removedProducts, productToRemove.id])
//     }
//     setCurrentProducts(currentProducts.filter((p) => p.id !== productId))
//   }

//   const handleSaveInvoice = async () => {
//     if (!token) {
//       console.error("Token mavjud emas")
//       return
//     }

//     if (newInvoice.date && currentProducts.length > 0) {
//       let orderId = dialogMode === "edit" ? selectedInvoice?.id : undefined

//       const headers = {
//         accept: "application/json",
//         Authorization: `Bearer ${token}`,
//         "Content-Type": "application/json",
//       }

//       const orderData = {
//         firm_id: parseInt(companyId),
//         day: newInvoice.date,
//         recorded_by: newInvoice.supplier,
//       }

//       try {
//         if (dialogMode === "add") {
//           const response = await fetch(`${API_BASE}/orders`, {
//             method: "POST",
//             headers,
//             body: JSON.stringify(orderData),
//           })
          
//           if (response.status === 401) {
//             console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//             return
//           }

//           if (!response.ok) {
//             throw new Error(`POST error! status: ${response.status}`)
//           }
          
//           const data = await response.json()
//           orderId = data.order ? data.order.id : data.id
//           console.log("Created order:", data)
//         } else if (dialogMode === "edit" && orderId) {
//           const response = await fetch(`${API_BASE}/orders/${orderId}`, {
//             method: "PUT",
//             headers,
//             body: JSON.stringify({
//               day: newInvoice.date,
//               recorded_by: newInvoice.supplier,
//             }),
//           })
          
//           if (response.status === 401) {
//             console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//             return
//           }

//           if (!response.ok) {
//             throw new Error(`PUT error! status: ${response.status}`)
//           }

//           for (const removedId of removedProducts) {
//             const delResponse = await fetch(`${API_BASE}/products/${removedId}`, {
//               method: "DELETE",
//               headers,
//             })
//             if (!delResponse.ok) {
//               console.error(`Failed to delete product ${removedId}: ${delResponse.status}`)
//             }
//           }
//         }

//         for (const product of currentProducts) {
//           const productData = {
//             order_id: orderId,
//             name: product.name,
//             karobkadagi_soni: product.packageCount.toString(),
//             necha_karobka_kelgani: product.packagesReceived.toString(),
//             kelgan_narxi_dona: product.unitPrice.toString(),
//             kelgan_narxi_blok: product.wholesalePrice.toString(),
//             sotish_narxi_dona: product.sellingUnit?.toString() || "0",
//             sotish_narxi_blok: product.sellingWholesale?.toString() || "0",
//             sotish_narxi_optom_dona: product.sellingBulkUnit?.toString() || "0",
//             sotish_narxi_optom_blok: product.sellingBulkWholesale?.toString() || "0",
//             sotish_narxi_toyga_dona: product.sellingEventUnit?.toString() || "0",
//             sotish_narxi_toyga_blok: product.sellingEventWholesale?.toString() || "0",
//           }

//           let productResponse
//           if (product.isNew) {
//             productResponse = await fetch(`${API_BASE}/products`, {
//               method: "POST",
//               headers,
//               body: JSON.stringify(productData),
//             })
//           } else {
//             productResponse = await fetch(`${API_BASE}/products/${product.id}`, {
//               method: "PUT",
//               headers,
//               body: JSON.stringify(productData),
//             })
//           }
          
//           if (productResponse.status === 401) {
//             console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//             return
//           }

//           if (!productResponse.ok) {
//             console.error(`Failed to save product ${product.id}: ${productResponse.status}`)
//           }
//         }

//         setNewInvoice({ date: "", supplier: "" })
//         setCurrentProducts([])
//         setRemovedProducts([])
//         setIsDialogOpen(false)
//         setEditingProduct(null)
//         fetchInvoices()
//       } catch (error) {
//         console.error("Failed to save invoice:", error)
//       }
//     }
//   }

//   const handleDelete = async (invoiceId: number) => {
//     if (!token) {
//       console.error("Token mavjud emas")
//       return
//     }

//     try {
//       const headers = {
//         accept: "application/json",
//         Authorization: `Bearer ${token}`,
//         "Content-Type": "application/json",
//       }

//       const response = await fetch(`${API_BASE}/orders/${invoiceId}`, {
//         method: "DELETE",
//         headers,
//       })
      
//       if (response.status === 401) {
//         console.error("Unauthorized - Token noto'g'ri yoki muddati o'tgan")
//         return
//       }

//       if (!response.ok) {
//         throw new Error(`DELETE error! status: ${response.status}`)
//       }
      
//       setDeleteConfirm({ open: false, invoiceId: null })
//       fetchInvoices()
//     } catch (error) {
//       console.error("Failed to delete invoice:", error)
//     }
//   }

//   const openAddDialog = () => {
//     setDialogMode("add")
//     setNewInvoice({ date: "", supplier: "" })
//     setCurrentProducts([])
//     setRemovedProducts([])
//     setEditingProduct(null)
//     setIsDialogOpen(true)
//   }

//   const openEditDialog = (invoice: Invoice) => {
//     setSelectedInvoice(invoice)
//     setDialogMode("edit")
//     setNewInvoice({ date: invoice.date, supplier: invoice.supplier })
//     setCurrentProducts(invoice.products.map((p) => ({ ...p, isNew: false })))
//     setRemovedProducts([])
//     setEditingProduct(null)
//     setIsDialogOpen(true)
//   }

//   const openViewDialog = async (invoiceId: number) => {
//     const invoice = await fetchSingleInvoice(invoiceId)
//     if (invoice) {
//       setSelectedInvoice(invoice)
//       setExpandedSellingPrices(new Set())
//       setIsViewDialogOpen(true)
//     }
//   }

//   const toggleSellingPrices = (productId: number) => {
//     const newSet = new Set(expandedSellingPrices)
//     if (newSet.has(productId)) {
//       newSet.delete(productId)
//     } else {
//       newSet.add(productId)
//     }
//     setExpandedSellingPrices(newSet)
//   }

//   const formatCurrency = (amount: number) => {
//     return new Intl.NumberFormat("uz-UZ").format(amount)
//   }

//   const groupedInvoices = invoices.reduce(
//     (acc, invoice) => {
//       if (!acc[invoice.date]) {
//         acc[invoice.date] = []
//       }
//       acc[invoice.date].push(invoice)
//       return acc
//     },
//     {} as Record<string, Invoice[]>,
//   )

//   if (!token) {
//     return (
//       <div className="flex items-center justify-center min-h-screen">
//         <div className="text-center">
//           <p className="text-lg text-muted-foreground">Tizimga kiring...</p>
//         </div>
//       </div>
//     )
//   }

//   if (isLoading) {
//     return (
//       <div className="flex items-center justify-center min-h-screen">
//         <div className="text-center">
//           <p className="text-lg text-muted-foreground">Yuklanmoqda...</p>
//         </div>
//       </div>
//     )
//   }

//   const InvoiceCard = ({ date, invoices: dateInvoices }: { date: string; invoices: Invoice[] }) => (
//     <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300">
//       <CardContent className="p-4">
//         <div className="space-y-4">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <Calendar className="w-5 h-5 text-blue-500" />
//               <h3 className="font-bold text-foreground text-lg">{date}</h3>
//             </div>
//             <Badge variant="outline" className="text-xs">
//               {dateInvoices.length} ta
//             </Badge>
//           </div>

//           <div className="space-y-2">
//             {dateInvoices.map((invoice) => (
//               <div key={invoice.id} className="p-3 bg-accent/20 rounded-lg">
//                 <div className="flex justify-between items-start mb-2">
//                   <div>
//                     <p className="font-medium text-foreground">#{invoice.id}</p>
//                     <p className="text-sm text-muted-foreground">{invoice.supplier}</p>
//                   </div>
//                   <p className="text-sm font-bold text-green-500">{formatCurrency(invoice.totalAmount)}</p>
//                 </div>

//                 <div className="flex flex-wrap gap-2 mt-3">
//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => openViewDialog(invoice.id)}
//                     className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 flex-1"
//                   >
//                     <Eye className="w-4 h-4 mr-1" />
//                     Ko'rish
//                   </Button>

//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => openEditDialog(invoice)}
//                     className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10"
//                   >
//                     <Edit className="w-4 h-4" />
//                   </Button>

//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => setDeleteConfirm({ open: true, invoiceId: invoice.id })}
//                     className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
//                   >
//                     <Trash2 className="w-4 h-4" />
//                   </Button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       </CardContent>
//     </Card>
//   )

//   return (
//     <div className="space-y-6 p-4 md:p-0">
//       <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
//         <div className="flex items-center space-x-4 w-full lg:w-auto">
//           <Button
//             variant="ghost"
//             onClick={() => router.back()}
//             className="text-muted-foreground hover:text-foreground"
//           >
//             <ArrowLeft className="w-4 h-4 mr-2" />
//             Orqaga
//           </Button>
//           <div className="flex-1">
//             <h1 className="text-2xl md:text-3xl font-bold text-foreground">Nakladnoylar</h1>
//             <p className="text-muted-foreground mt-1 text-sm">Firma #{companyId}</p>
//           </div>
//         </div>

//         <Button
//           onClick={openAddDialog}
//           className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white w-full lg:w-auto"
//         >
//           <Plus className="w-4 h-4 mr-2" />
//           Yangi Nakladnoy
//         </Button>
//       </div>

//       <div className="block md:hidden space-y-4">
//         {Object.entries(groupedInvoices).map(([date, dateInvoices]) => (
//           <InvoiceCard key={date} date={date} invoices={dateInvoices} />
//         ))}
//       </div>

//       <div className="hidden md:block">
//         <Card className="bg-card/50 border-border backdrop-blur-sm">
//           <CardHeader>
//             <CardTitle className="text-foreground flex items-center">
//               <FileText className="w-5 h-5 mr-2" />
//               Nakladnoylar ro'yxati
//             </CardTitle>
//           </CardHeader>
//           <CardContent>
//             <div className="overflow-x-auto">
//               <Table>
//                 <TableHeader>
//                   <TableRow className="border-border">
//                     <TableHead className="text-muted-foreground">Sana</TableHead>
//                     <TableHead className="text-muted-foreground">Kim yozdi</TableHead>
//                     <TableHead className="text-muted-foreground">Amallar</TableHead>
//                   </TableRow>
//                 </TableHeader>
//                 <TableBody>
//                   {invoices.map((invoice) => (
//                     <TableRow
//                       key={invoice.id}
//                       className="border-border hover:bg-accent/50"
//                     >
//                       <TableCell className="text-foreground font-medium">{invoice.date}</TableCell>
//                       <TableCell className="text-foreground">{invoice.supplier}</TableCell>
//                       <TableCell>
//                         <div className="flex items-center space-x-2">
//                           <Button
//                             size="sm"
//                             variant="ghost"
//                             onClick={() => openViewDialog(invoice.id)}
//                             className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10"
//                           >
//                             <Eye className="w-4 h-4" />
//                           </Button>
//                           <Button
//                             size="sm"
//                             variant="ghost"
//                             onClick={() => openEditDialog(invoice)}
//                             className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10"
//                           >
//                             <Edit className="w-4 h-4" />
//                           </Button>
//                           <Button
//                             size="sm"
//                             variant="ghost"
//                             onClick={() => setDeleteConfirm({ open: true, invoiceId: invoice.id })}
//                             className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
//                           >
//                             <Trash2 className="w-4 h-4" />
//                           </Button>
//                         </div>
//                       </TableCell>
//                     </TableRow>
//                   ))}
//                 </TableBody>
//               </Table>
//             </div>
//           </CardContent>
//         </Card>
//       </div>

//       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
//         <DialogContent className="bg-card border-border text-foreground max-w-md md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-y-auto p-0">
//           <DialogHeader className="p-4 md:p-6 border-b border-border">
//             <DialogTitle className="text-xl md:text-2xl font-bold">
//               {dialogMode === "add" ? "Yangi Nakladnoy" : "Tahrirlash"}
//             </DialogTitle>
//           </DialogHeader>
//           <div className="p-4 md:p-6 space-y-6">
//             <div className="bg-accent/10 rounded-lg p-4 md:p-6">
//               <h3 className="text-lg font-semibold mb-4 flex items-center">
//                 <Calendar className="w-5 h-5 mr-2 text-blue-500" /> 
//                 Asosiy ma'lumotlar
//               </h3>
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                 <div className="space-y-2">
//                   <Label htmlFor="invoiceDate">
//                     Sana <span className="text-red-500">*</span>
//                   </Label>
//                   <Input
//                     id="invoiceDate"
//                     type="date"
//                     value={newInvoice.date}
//                     onChange={(e) => setNewInvoice({ ...newInvoice, date: e.target.value })}
//                     className="h-12"
//                   />
//                 </div>
//                 <div className="space-y-2">
//                   <Label htmlFor="supplier">
//                     Kim yozdi <span className="text-red-500">*</span>
//                   </Label>
//                   <Input
//                     id="supplier"
//                     value={newInvoice.supplier}
//                     onChange={(e) => setNewInvoice({ ...newInvoice, supplier: e.target.value })}
//                     className="h-12"
//                     placeholder="Ism"
//                   />
//                 </div>
//               </div>
//             </div>

//             <div className="space-y-4">
//               <h3 className="text-lg font-semibold flex items-center">
//                 <Package className="w-5 h-5 mr-2 text-green-500" /> 
//                 Mahsulot qo'shish
//               </h3>

//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//                 <div className="space-y-4">
//                   <div className="bg-accent/5 rounded-lg p-4">
//                     <h4 className="font-medium mb-3 flex items-center text-sm">
//                       <Box className="w-4 h-4 mr-2" /> Asosiy
//                     </h4>
//                     <div className="space-y-3">
//                       <div>
//                         <Label htmlFor="productName">
//                           Nomi <span className="text-red-500">*</span>
//                         </Label>
//                         <Input
//                           id="productName"
//                           value={newProduct.name}
//                           onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
//                           placeholder="Mahsulot nomi"
//                         />
//                       </div>
//                       <div className="grid grid-cols-2 gap-3">
//                         <div>
//                           <Label htmlFor="packageCount">
//                             Karobki <span className="text-red-500">*</span>
//                           </Label>
//                           <Input
//                             id="packageCount"
//                             type="number"
//                             min="0"
//                             value={newProduct.packageCount}
//                             onChange={(e) => setNewProduct({ ...newProduct, packageCount: e.target.value })}
//                             placeholder="0"
//                           />
//                         </div>
//                         <div>
//                           <Label htmlFor="packagesReceived">
//                             Kelgan <span className="text-red-500">*</span>
//                           </Label>
//                           <Input
//                             id="packagesReceived"
//                             type="number"
//                             min="0"
//                             value={newProduct.packagesReceived}
//                             onChange={(e) => setNewProduct({ ...newProduct, packagesReceived: e.target.value })}
//                             placeholder="0"
//                           />
//                         </div>
//                       </div>
//                     </div>
//                   </div>

//                   <div className="bg-accent/5 rounded-lg p-4">
//                     <h4 className="font-medium mb-3 flex items-center text-sm">
//                       <DollarSign className="w-4 h-4 mr-2" /> Kelgan narx
//                     </h4>
//                     <div className="grid grid-cols-2 gap-3">
//                       <div>
//                         <Label htmlFor="unitPrice">
//                           Dona <span className="text-red-500">*</span>
//                         </Label>
//                         <Input
//                           id="unitPrice"
//                           type="number"
//                           min="0"
//                           value={newProduct.unitPrice}
//                           onChange={(e) => setNewProduct({ ...newProduct, unitPrice: e.target.value })}
//                           placeholder="0"
//                         />
//                       </div>
//                       <div>
//                         <Label htmlFor="wholesalePrice">
//                           Blok <span className="text-red-500">*</span>
//                         </Label>
//                         <Input
//                           id="wholesalePrice"
//                           type="number"
//                           min="0"
//                           value={newProduct.wholesalePrice}
//                           onChange={(e) => setNewProduct({ ...newProduct, wholesalePrice: e.target.value })}
//                           placeholder="0"
//                         />
//                       </div>
//                     </div>
//                   </div>
//                 </div>

//                 <div className="hidden md:block space-y-4">
//                   <div className="bg-accent/5 rounded-lg p-4">
//                     <h4 className="font-medium mb-3 flex items-center text-sm">
//                       <ShoppingBag className="w-4 h-4 mr-2" /> Sotish narx
//                     </h4>
//                     <div className="space-y-2">
//                       {[
//                         { key: 'sellingUnit', label: 'Oddiy dona' },
//                         { key: 'sellingWholesale', label: 'Oddiy blok' },
//                         { key: 'sellingBulkUnit', label: 'Optom dona' },
//                         { key: 'sellingBulkWholesale', label: 'Optom blok' },
//                         { key: 'sellingEventUnit', label: "To'yga dona" },
//                         { key: 'sellingEventWholesale', label: "To'yga blok" },
//                       ].map(({ key, label }) => (
//                         <div key={key}>
//                           <Label htmlFor={key} className="text-xs">
//                             {label}
//                           </Label>
//                           <Input
//                             id={key}
//                             type="number"
//                             min="0"
//                             value={newProduct[key as keyof typeof newProduct] as string}
//                             onChange={(e) => setNewProduct({ ...newProduct, [key]: e.target.value })}
//                             placeholder="0"
//                             className="h-9"
//                           />
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               <div className="md:hidden">
//                 <div className="bg-accent/5 rounded-lg p-4">
//                   <h4 className="font-medium mb-3 flex items-center text-sm">
//                     <ShoppingBag className="w-4 h-4 mr-2" /> Sotish narx
//                   </h4>
//                   <div className="space-y-2">
//                     {[
//                       { key: 'sellingUnit', label: 'Oddiy dona' },
//                       { key: 'sellingWholesale', label: 'Oddiy blok' },
//                       { key: 'sellingBulkUnit', label: 'Optom dona' },
//                       { key: 'sellingBulkWholesale', label: 'Optom blok' },
//                       { key: 'sellingEventUnit', label: "To'yga dona" },
//                       { key: 'sellingEventWholesale', label: "To'yga blok" },
//                     ].map(({ key, label }) => (
//                       <div key={key}>
//                         <Label htmlFor={key} className="text-xs">
//                           {label}
//                         </Label>
//                         <Input
//                           id={key}
//                           type="number"
//                           min="0"
//                           value={newProduct[key as keyof typeof newProduct] as string}
//                           onChange={(e) => setNewProduct({ ...newProduct, [key]: e.target.value })}
//                           placeholder="0"
//                           className="h-9"
//                         />
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               </div>

//               <Button
//                 onClick={addOrUpdateProduct}
//                 className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
//                 disabled={!newProduct.name || !newProduct.packageCount || !newProduct.packagesReceived || !newProduct.unitPrice || !newProduct.wholesalePrice}
//               >
//                 <Plus className="w-4 h-4 mr-2" />
//                 {editingProduct ? "Yangilash" : "Qo'shish"}
//               </Button>
//             </div>

//             {currentProducts.length > 0 && (
//               <div className="space-y-4">
//                 <h3 className="text-lg font-semibold flex items-center">
//                   <FileText className="w-5 h-5 mr-2 text-blue-500" /> 
//                   Mahsulotlar ({currentProducts.length})
//                 </h3>

//                 <div className="md:hidden space-y-2">
//                   {currentProducts.map((product) => (
//                     <Card key={product.id} className="bg-background">
//                       <CardContent className="p-3">
//                         <div className="flex justify-between items-start mb-2">
//                           <div>
//                             <h4 className="font-medium">{product.name}</h4>
//                             <p className="text-xs text-muted-foreground">
//                               {product.packageCount} x {product.packagesReceived}
//                             </p>
//                           </div>
//                           <div className="flex gap-1">
//                             <Button
//                               size="sm"
//                               variant="ghost"
//                               onClick={() => startEditProduct(product)}
//                               className="h-8 w-8 p-0 text-yellow-600"
//                             >
//                               <Edit className="w-4 h-4" />
//                             </Button>
//                             <Button
//                               size="sm"
//                               variant="ghost"
//                               onClick={() => removeProduct(product.id)}
//                               className="h-8 w-8 p-0 text-red-600"
//                             >
//                               <Trash2 className="w-4 h-4" />
//                             </Button>
//                           </div>
//                         </div>
//                       </CardContent>
//                     </Card>
//                   ))}
//                 </div>

//                 <div className="hidden md:block overflow-x-auto rounded-lg border">
//                   <Table>
//                     <TableHeader>
//                       <TableRow className="bg-accent/20">
//                         <TableHead>Nomi</TableHead>
//                         <TableHead className="w-20">Karobki</TableHead>
//                         <TableHead className="w-20">Kelgan</TableHead>
//                         <TableHead className="w-24">Dona</TableHead>
//                         <TableHead className="w-24">Blok</TableHead>
//                         <TableHead className="w-20">Amal</TableHead>
//                       </TableRow>
//                     </TableHeader>
//                     <TableBody>
//                       {currentProducts.map((product) => (
//                         <TableRow key={product.id}>
//                           <TableCell className="font-medium">{product.name}</TableCell>
//                           <TableCell className="text-center">{product.packageCount}</TableCell>
//                           <TableCell className="text-center">{product.packagesReceived}</TableCell>
//                           <TableCell className="text-right">{formatCurrency(product.unitPrice)}</TableCell>
//                           <TableCell className="text-right">{formatCurrency(product.wholesalePrice)}</TableCell>
//                           <TableCell>
//                             <div className="flex gap-1">
//                               <Button
//                                 size="sm"
//                                 variant="ghost"
//                                 onClick={() => startEditProduct(product)}
//                                 className="h-8 w-8 p-0 text-yellow-600"
//                               >
//                                 <Edit className="w-4 h-4" />
//                               </Button>
//                               <Button
//                                 size="sm"
//                                 variant="ghost"
//                                 onClick={() => removeProduct(product.id)}
//                                 className="h-8 w-8 p-0 text-red-600"
//                               >
//                                 <Trash2 className="w-4 h-4" />
//                               </Button>
//                             </div>
//                           </TableCell>
//                         </TableRow>
//                       ))}
//                     </TableBody>
//                   </Table>
//                 </div>
//               </div>
//             )}

//             <div className="pt-4 border-t">
//               <Button
//                 onClick={handleSaveInvoice}
//                 className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 h-12"
//                 disabled={currentProducts.length === 0 || !newInvoice.date || !newInvoice.supplier}
//               >
//                 <Save className="w-5 h-5 mr-2" />
//                 {dialogMode === "add" ? "Saqlash" : "Yangilash"}
//               </Button>
//             </div>
//           </div>
//         </DialogContent>
//       </Dialog>

//       <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
//         <DialogContent className="bg-card border-border text-foreground max-w-md md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-y-auto p-0">
//           <DialogHeader className="p-4 md:p-6 border-b">
//             <DialogTitle className="text-xl md:text-2xl font-bold">
//               Nakladnoy #{selectedInvoice?.id}
//             </DialogTitle>
//           </DialogHeader>
//           <div className="p-4 md:p-6 space-y-6">
//             {selectedInvoice && (
//               <>
//                 <div className="bg-accent/10 rounded-lg p-4">
//                   <h3 className="text-lg font-semibold mb-3 flex items-center">
//                     <Calendar className="w-5 h-5 mr-2 text-blue-500" /> 
//                     Ma'lumotlar
//                   </h3>
//                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                     <div>
//                       <Label className="text-sm text-muted-foreground">Sana</Label>
//                       <p className="font-medium">{selectedInvoice.date}</p>
//                     </div>
//                     <div>
//                       <Label className="text-sm text-muted-foreground">Kim yozdi</Label>
//                       <p>{selectedInvoice.supplier}</p>
//                     </div>
//                   </div>
//                 </div>

//                 {selectedInvoice.products.length > 0 ? (
//                   <div className="space-y-4">
//                     <h3 className="text-lg font-semibold flex items-center">
//                       <Package className="w-5 h-5 mr-2 text-green-500" /> 
//                       Mahsulotlar ({selectedInvoice.products.length})
//                     </h3>

//                     <div className="hidden md:block overflow-x-auto rounded-lg border">
//                       <Table>
//                         <TableHeader>
//                           <TableRow className="bg-accent/20">
//                             <TableHead>Nomi</TableHead>
//                             <TableHead className="w-20">Karobki</TableHead>
//                             <TableHead className="w-20">Kelgan</TableHead>
//                             <TableHead className="w-24">Dona</TableHead>
//                             <TableHead className="w-24">Blok</TableHead>
//                             <TableHead className="w-32">Sotish</TableHead>
//                           </TableRow>
//                         </TableHeader>
//                         <TableBody>
//                           {selectedInvoice.products.map((product) => (
//                             <TableRow key={product.id}>
//                               <TableCell className="font-medium">{product.name}</TableCell>
//                               <TableCell className="text-center">{product.packageCount}</TableCell>
//                               <TableCell className="text-center">{product.packagesReceived}</TableCell>
//                               <TableCell className="text-right">{formatCurrency(product.unitPrice)}</TableCell>
//                               <TableCell className="text-right">{formatCurrency(product.wholesalePrice)}</TableCell>
//                               <TableCell>
//                                 <Button
//                                   variant="ghost"
//                                   size="sm"
//                                   onClick={() => toggleSellingPrices(product.id)}
//                                   className="w-full text-left"
//                                 >
//                                   {expandedSellingPrices.has(product.id) ? (
//                                     <ChevronUp className="w-4 h-4 mr-1" />
//                                   ) : (
//                                     <ChevronDown className="w-4 h-4 mr-1" />
//                                   )}
//                                   Ko'rish
//                                 </Button>
//                                 {expandedSellingPrices.has(product.id) && (
//                                   <div className="mt-2 space-y-1 bg-accent/20 p-2 rounded text-xs">
//                                     {[
//                                       { label: 'Oddiy dona', value: product.sellingUnit },
//                                       { label: 'Oddiy blok', value: product.sellingWholesale },
//                                       { label: 'Optom dona', value: product.sellingBulkUnit },
//                                       { label: 'Optom blok', value: product.sellingBulkWholesale },
//                                       { label: "To'yga dona", value: product.sellingEventUnit },
//                                       { label: "To'yga blok", value: product.sellingEventWholesale },
//                                     ].map(({ label, value }) => (
//                                       <div key={label} className="flex justify-between">
//                                         <span className="text-muted-foreground">{label}:</span>
//                                         <span className="font-medium">{formatCurrency(value || 0)}</span>
//                                       </div>
//                                     ))}
//                                   </div>
//                                 )}
//                               </TableCell>
//                             </TableRow>
//                           ))}
//                         </TableBody>
//                       </Table>
//                     </div>

//                     <div className="md:hidden space-y-2">
//                       {selectedInvoice.products.map((product) => (
//                         <Card key={product.id} className="bg-background">
//                           <CardContent className="p-3">
//                             <div className="space-y-2">
//                               <div className="flex justify-between">
//                                 <h4 className="font-medium">{product.name}</h4>
//                                 <p className="text-sm">{formatCurrency(product.unitPrice)}</p>
//                               </div>
//                               <p className="text-xs text-muted-foreground">
//                                 Karobki: {product.packageCount} | Kelgan: {product.packagesReceived}
//                               </p>
//                               <Button
//                                 variant="ghost"
//                                 size="sm"
//                                 onClick={() => toggleSellingPrices(product.id)}
//                                 className="w-full text-left h-8"
//                               >
//                                 {expandedSellingPrices.has(product.id) ? (
//                                   <ChevronUp className="w-4 h-4 mr-1" />
//                                 ) : (
//                                   <ChevronDown className="w-4 h-4 mr-1" />
//                                 )}
//                                 Sotish narxlari
//                               </Button>
//                               {expandedSellingPrices.has(product.id) && (
//                                 <div className="space-y-1 bg-accent/20 p-2 rounded text-xs">
//                                   {[
//                                     { label: 'Oddiy dona', value: product.sellingUnit },
//                                     { label: 'Oddiy blok', value: product.sellingWholesale },
//                                     { label: 'Optom dona', value: product.sellingBulkUnit },
//                                     { label: 'Optom blok', value: product.sellingBulkWholesale },
//                                     { label: "To'yga dona", value: product.sellingEventUnit },
//                                     { label: "To'yga blok", value: product.sellingEventWholesale },
//                                   ].map(({ label, value }) => (
//                                     <div key={label} className="flex justify-between">
//                                       <span className="text-muted-foreground">{label}:</span>
//                                       <span className="font-medium">{formatCurrency(value || 0)}</span>
//                                     </div>
//                                   ))}
//                                 </div>
//                               )}
//                             </div>
//                           </CardContent>
//                         </Card>
//                       ))}
//                     </div>
//                   </div>
//                 ) : (
//                   <div className="text-center py-8 text-muted-foreground">
//                     <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
//                     <p className="text-sm">Mahsulotlar yo'q</p>
//                   </div>
//                 )}
//               </>
//             )}
//           </div>
//         </DialogContent>
//       </Dialog>
// {/* jami*/}
//       <ConfirmDialog
//         open={deleteConfirm.open}
//         onOpenChange={(open) => setDeleteConfirm({ open, invoiceId: null })}
//         onConfirm={() => deleteConfirm.invoiceId && handleDelete(deleteConfirm.invoiceId)}
//         title="O'chirish"
//         description="Nakladnoyni o'chirishni xohlaysizmi? Bu amalni qaytarib bo'lmaydi."
//       />
//     </div>
//   )
// }