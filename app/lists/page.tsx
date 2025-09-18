"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Plus, List, Search, Edit, Trash2, Eye, Printer } from "lucide-react"

interface Product {
  id: number
  name: string
  price: number
  quantity: number
  total: number
}

interface ProductList {
  id: number
  clientName: string
  clientPhone: string
  address: string
  whoWrote: string
  customerType: "retail" | "wholesale"
  date: string
  products: Product[]
  totalAmount: number
}

interface ApiProduct {
  id: number
  name: string
  retailPrice: number
  wholesalePrice: number
}

interface ApiWorker {
  id: number
  name: string
  phone: string
  amount: string
  day: string
  status: string
  summa: number
  image: string
  created_at: string
  updated_at: string
}

const API_BASE_URL = "https://adminapi.jasur-savdo.uz/api"
const TOKEN = "Bearer 22|zraWvuQtTbC2LET8zDy9kI6IXes9kjS3QXQDVbGY3d72e4f4"

export default function ListsPage() {
  const [lists, setLists] = useState<ProductList[]>([])
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [workers, setWorkers] = useState<ApiWorker[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedList, setSelectedList] = useState<ProductList | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; listId: number | null }>({
    open: false,
    listId: null,
  })

  const [newList, setNewList] = useState({
    clientName: "",
    clientPhone: "",
    address: "",
    whoWrote: "",
    customerType: "retail" as "retail" | "wholesale",
  })

  const [editList, setEditList] = useState({
    clientName: "",
    clientPhone: "",
    address: "",
    whoWrote: "",
    customerType: "retail" as "retail" | "wholesale",
  })

  const [currentProducts, setCurrentProducts] = useState<Product[]>([])
  const [editProducts, setEditProducts] = useState<Product[]>([])
  const [newProduct, setNewProduct] = useState({
    name: "",
    quantity: "",
  })

  const [editProduct, setEditProduct] = useState({
    name: "",
    quantity: "",
  })

  // Fetch workers from API
  const fetchWorkers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/workers`, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: TOKEN,
        },
      })
      if (response.ok) {
        const data: ApiWorker[] = await response.json()
        setWorkers(data)
        // Set default whoWrote to the first worker's name if available
        if (data.length > 0 && !newList.whoWrote) {
          setNewList((prev) => ({ ...prev, whoWrote: data[0].name }))
        }
      } else {
        console.error("Error fetching workers:", await response.text())
      }
    } catch (error) {
      console.error("Error fetching workers:", error)
    }
  }

  // Fetch products from API (assumed endpoint)
  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: TOKEN,
        },
      })
      if (response.ok) {
        const data: ApiProduct[] = await response.json()
        setProducts(data)
      } else {
        console.error("Error fetching products:", await response.text())
      }
    } catch (error) {
      console.error("Error fetching products:", error)
    }
  }

  // Fetch all lists from API
  const fetchLists = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/optomchilar`, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: TOKEN,
        },
      })
      if (response.ok) {
        const data = await response.json()
        const formattedLists: ProductList[] = data.map((item: any) => ({
          id: item.id,
          clientName: item.name,
          clientPhone: item.phone,
          address: item.address,
          whoWrote: item.recorded_by,
          customerType: item.sale_type === "optom" ? "wholesale" : "retail",
          date: new Date(item.created_at).toISOString().split("T")[0],
          products: item.sales?.[0]?.sale_items?.map((saleItem: any) => ({
            id: saleItem.id,
            name: saleItem.name || products.find((p) => p.id === Number(saleItem.product_id))?.name || "Unknown",
            price: Number(saleItem.price),
            quantity: Number(saleItem.quantity),
            total: Number(saleItem.subtotal),
          })) || [],
          totalAmount: Number(item.sales?.[0]?.total_sum) || 0,
        }))
        setLists(formattedLists)
      } else {
        console.error("Error fetching lists:", await response.text())
      }
    } catch (error) {
      console.error("Error fetching lists:", error)
    }
  }

  // Fetch single list by ID
  const fetchListById = async (id: number): Promise<ProductList | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/optomchilar/${id}`, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: TOKEN,
        },
      })
      if (response.ok) {
        const data = await response.json()
        const item = data.optomchi || data
        const formattedList: ProductList = {
          id: item.id,
          clientName: item.name,
          clientPhone: item.phone,
          address: item.address,
          whoWrote: item.recorded_by,
          customerType: item.sale_type === "optom" ? "wholesale" : "retail",
          date: new Date(item.created_at).toISOString().split("T")[0],
          products: item.sales?.[0]?.sale_items?.map((saleItem: any) => ({
            id: saleItem.id,
            name: saleItem.name || products.find((p) => p.id === Number(saleItem.product_id))?.name || "Unknown",
            price: Number(saleItem.price),
            quantity: Number(saleItem.quantity),
            total: Number(saleItem.subtotal),
          })) || [],
          totalAmount: Number(item.sales?.[0]?.total_sum) || 0,
        }
        return formattedList
      } else {
        console.error(`Error fetching list ${id}:`, await response.text())
        return null
      }
    } catch (error) {
      console.error(`Error fetching list ${id}:`, error)
      return null
    }
  }

  // Load initial data
  useEffect(() => {
    fetchWorkers()
    fetchProducts()
    fetchLists()
  }, [])

  const filteredLists = lists.filter(
    (list) =>
      list.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      list.clientPhone.includes(searchTerm) ||
      list.address.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const addProduct = () => {
    if (newProduct.name && newProduct.quantity) {
      const quantity = Number.parseFloat(newProduct.quantity)
      const selectedProduct = products.find((p) => p.name === newProduct.name)
      const price = selectedProduct
        ? newList.customerType === "retail"
          ? selectedProduct.retailPrice
          : selectedProduct.wholesalePrice
        : 0

      const product: Product = {
        id: Date.now(),
        name: newProduct.name,
        price: price,
        quantity: quantity,
        total: price * quantity,
      }
      setCurrentProducts([...currentProducts, product])
      setNewProduct({ name: "", quantity: "" })
    }
  }

  const addEditProduct = () => {
    if (editProduct.name && editProduct.quantity && selectedList) {
      const quantity = Number.parseFloat(editProduct.quantity)
      const selectedProduct = products.find((p) => p.name === editProduct.name)
      const price = selectedProduct
        ? editList.customerType === "retail"
          ? selectedProduct.retailPrice
          : selectedProduct.wholesalePrice
        : 0

      const product: Product = {
        id: Date.now(),
        name: editProduct.name,
        price: price,
        quantity: quantity,
        total: price * quantity,
      }
      setEditProducts([...editProducts, product])
      setEditProduct({ name: "", quantity: "" })
    }
  }

  const removeProduct = (productId: number) => {
    setCurrentProducts(currentProducts.filter((p) => p.id !== productId))
  }

  const removeEditProduct = (productId: number) => {
    setEditProducts(editProducts.filter((p) => p.id !== productId))
  }

  const handleAddList = async () => {
    if (newList.clientName && newList.clientPhone && newList.whoWrote && currentProducts.length > 0) {
      const totalAmount = currentProducts.reduce((sum, product) => sum + product.total, 0)
      const payload = {
        name: newList.clientName,
        phone: newList.clientPhone,
        address: newList.address,
        sale_type: newList.customerType === "wholesale" ? "optom" : "toychi",
        recorded_by: newList.whoWrote,
        items: currentProducts.map((product, index) => ({
          product_id: products.find((p) => p.name === product.name)?.id || index + 1,
          name: product.name,
          quantity: product.quantity,
          unit: "dona",
          price: product.price,
        })),
      }

      try {
        const response = await fetch(`${API_BASE_URL}/optomchilar`, {
          method: "POST",
          headers: {
            accept: "application/json",
            Authorization: TOKEN,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })
        if (response.ok) {
          await fetchLists()
          setNewList({ clientName: "", clientPhone: "", address: "", whoWrote: workers[0]?.name || "", customerType: "retail" })
          setCurrentProducts([])
          setIsAddDialogOpen(false)
        } else {
          console.error("Error adding list:", await response.text())
        }
      } catch (error) {
        console.error("Error adding list:", error)
      }
    }
  }

  const handleEditList = async () => {
    if (selectedList && editList.whoWrote) {
      const totalAmount = editProducts.reduce((sum, product) => sum + product.total, 0)
      const payload = {
        name: editList.clientName,
        phone: editList.clientPhone,
        address: editList.address,
        sale_type: editList.customerType === "wholesale" ? "optom" : "toychi",
        recorded_by: editList.whoWrote,
        items: editProducts.map((product, index) => ({
          product_id: products.find((p) => p.name === product.name)?.id || index + 1,
          name: product.name,
          quantity: product.quantity,
          unit: "dona",
          price: product.price,
        })),
      }

      try {
        const response = await fetch(`${API_BASE_URL}/optomchilar/${selectedList.id}`, {
          method: "PUT",
          headers: {
            accept: "application/json",
            Authorization: TOKEN,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })
        if (response.ok) {
          await fetchLists()
          setIsEditDialogOpen(false)
          setSelectedList(null)
          setEditList({ clientName: "", clientPhone: "", address: "", whoWrote: "", customerType: "retail" })
          setEditProducts([])
        } else {
          console.error("Error updating list:", await response.text())
        }
      } catch (error) {
        console.error("Error updating list:", error)
      }
    }
  }

  const handleDelete = async (listId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/optomchilar/${listId}`, {
        method: "DELETE",
        headers: {
          accept: "application/json",
          Authorization: TOKEN,
        },
      })
      if (response.ok) {
        setLists(lists.filter((list) => list.id !== listId))
        setDeleteConfirm({ open: false, listId: null })
      } else {
        console.error("Error deleting list:", await response.text())
      }
    } catch (error) {
      console.error("Error deleting list:", error)
    }
  }

  const handlePrint = (list: ProductList) => {
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Chek - ${list.clientName}</title>
            <style>
              body { font-family: 'Courier New', monospace; font-size: 12px; margin: 20px; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
              .company-info { text-align: center; margin-bottom: 15px; }
              .client-info { margin-bottom: 15px; }
              .products { margin-bottom: 15px; }
              .product-line { display: flex; justify-content: space-between; margin-bottom: 5px; }
              .total { border-top: 2px solid #000; padding-top: 10px; text-align: right; font-weight: bold; }
              .footer { text-align: center; margin-top: 15px; border-top: 1px solid #000; padding-top: 10px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>JASUR SAVDO</h2>
              <p>Biznes Boshqaruv Tizimi</p>
            </div>
            
            <div class="company-info">
              <p>📞 +998 95 959 38 89</p>
              <p>📱 Instagram: @jasur_savdo</p>
            </div>
            
            <div class="client-info">
              <p><strong>Mijoz:</strong> ${list.clientName}</p>
              <p><strong>Telefon:</strong> ${list.clientPhone}</p>
              <p><strong>Manzil:</strong> ${list.address}</p>
              <p><strong>Sana:</strong> ${list.date}</p>
              <p><strong>Kim yozdi:</strong> ${list.whoWrote}</p>
              <p><strong>Mijoz turi:</strong> ${list.customerType === "retail" ? "Chakana" : "Ulgurji"}</p>
            </div>
            
            <div class="products">
              <h3>Mahsulotlar:</h3>
              ${list.products
                .map(
                  (product) => `
                <div class="product-line">
                  <span>${product.name} (${product.quantity})</span>
                  <span>${new Intl.NumberFormat("uz-UZ").format(product.total)} so'm</span>
                </div>
              `,
                )
                .join("")}
            </div>
            
            <div class="total">
              <h3>JAMI: ${new Intl.NumberFormat("uz-UZ").format(list.totalAmount)} so'm</h3>
            </div>
            
            <div class="footer">
              <p>Rahmat! Yana tashrif buyuring!</p>
              <p>Chek raqami: #${list.id}</p>
            </div>
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("uz-UZ").format(amount) + " so'm"
  }

  // Mobile Card Component
  const ListCard = ({ list }: { list: ProductList }) => (
    <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300 transform hover:scale-[1.02] animate-in fade-in-0">
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-foreground text-lg">{list.clientName}</h3>
            <Badge variant={list.customerType === "retail" ? "default" : "secondary"}>
              {list.customerType === "retail" ? "Chakana" : "Ulgurji"}
            </Badge>
          </div>

          <div className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Telefon:</p>
              <p className="text-foreground">{list.clientPhone}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Manzil:</p>
              <p className="text-foreground">{list.address}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Sana:</p>
                <p className="text-foreground">{list.date}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Kim yozdi:</p>
                <p className="text-foreground">{list.whoWrote}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500/10 to-green-600/10 rounded-lg p-3">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground text-sm">Jami summa:</span>
              <span className="text-green-500 font-bold text-xl">{formatCurrency(list.totalAmount)}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{list.products.length} ta mahsulot</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const listData = await fetchListById(list.id)
                if (listData) {
                  setSelectedList(listData)
                  setIsViewDialogOpen(true)
                }
              }}
              className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200 flex-1"
            >
              <Eye className="w-4 h-4 mr-1" />
              Ko'rish
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => handlePrint(list)}
              className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200 flex-1"
            >
              <Printer className="w-4 h-4 mr-1" />
              Chop
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const listData = await fetchListById(list.id)
                if (listData) {
                  setSelectedList(listData)
                  setEditList({
                    clientName: listData.clientName,
                    clientPhone: listData.clientPhone,
                    address: listData.address,
                    whoWrote: listData.whoWrote,
                    customerType: listData.customerType,
                  })
                  setEditProducts([...listData.products])
                  setIsEditDialogOpen(true)
                }
              }}
              className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
            >
              <Edit className="w-4 h-4" />
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setDeleteConfirm({ open: true, listId: list.id })}
              className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Ro'yxatlar</h1>
          <p className="text-muted-foreground mt-1">Mahsulotlar ro'yxati boshqaruvi</p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Yangi ro'yxat
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border text-foreground max-w-4xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
            <DialogHeader>
              <DialogTitle>Yangi ro'yxat yaratish</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="clientName">Mijoz ismi</Label>
                  <Input
                    id="clientName"
                    value={newList.clientName}
                    onChange={(e) => setNewList({ ...newList, clientName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Mijoz ismini kiriting"
                  />
                </div>
                <div>
                  <Label htmlFor="clientPhone">Mijoz telefoni</Label>
                  <Input
                    id="clientPhone"
                    value={newList.clientPhone}
                    onChange={(e) => setNewList({ ...newList, clientPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
                <div>
                  <Label htmlFor="address">Manzil</Label>
                  <Input
                    id="address"
                    value={newList.address}
                    onChange={(e) => setNewList({ ...newList, address: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Mijoz manzili"
                  />
                </div>
                <div>
                  <Label htmlFor="customerType">Mijoz turi</Label>
                  <Select
                    value={newList.customerType}
                    onValueChange={(value: "retail" | "wholesale") => setNewList({ ...newList, customerType: value })}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="retail">Chakana</SelectItem>
                      <SelectItem value="wholesale">Ulgurji</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="whoWrote">Kim yozdi</Label>
                  <Select
                    value={newList.whoWrote}
                    onValueChange={(value) => setNewList({ ...newList, whoWrote: value })}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Ishchi tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {workers.map((worker) => (
                        <SelectItem key={worker.id} value={worker.name}>
                          {worker.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="text-lg font-semibold text-foreground mb-4">Mahsulot qo'shish</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <Label htmlFor="productName">Mahsulot nomi</Label>
                    <Select
                      value={newProduct.name}
                      onValueChange={(value) => setNewProduct({ ...newProduct, name: value })}
                    >
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Mahsulot tanlang" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.name}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="productQuantity">Miqdor</Label>
                    <Input
                      id="productQuantity"
                      type="number"
                      value={newProduct.quantity}
                      onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                      className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label>Narx</Label>
                    <div className="p-2 bg-accent/20 rounded border text-sm text-muted-foreground">
                      {newProduct.name && products.find((p) => p.name === newProduct.name)
                        ? formatCurrency(
                            newList.customerType === "retail"
                              ? products.find((p) => p.name === newProduct.name)!.retailPrice
                              : products.find((p) => p.name === newProduct.name)!.wholesalePrice,
                          )
                        : "Mahsulot tanlang"}
                    </div>
                  </div>
                  <div className="flex items-end">
                    <Button
                      onClick={addProduct}
                      className="w-full bg-blue-600 hover:bg-blue-700 transition-all duration-200 transform hover:scale-105"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Qo'shish
                    </Button>
                  </div>
                </div>
              </div>

              {currentProducts.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Mahsulotlar ro'yxati</h3>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead className="text-muted-foreground">Mahsulot</TableHead>
                          <TableHead className="text-muted-foreground">Narx</TableHead>
                          <TableHead className="text-muted-foreground">Miqdor</TableHead>
                          <TableHead className="text-muted-foreground">Jami</TableHead>
                          <TableHead className="text-muted-foreground">Amallar</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentProducts.map((product) => (
                          <TableRow key={product.id} className="border-border">
                            <TableCell className="text-foreground">{product.name}</TableCell>
                            <TableCell className="text-foreground">{formatCurrency(product.price)}</TableCell>
                            <TableCell className="text-foreground">{product.quantity}</TableCell>
                            <TableCell className="text-foreground font-medium">
                              {formatCurrency(product.total)}
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => removeProduct(product.id)}
                                className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-4 text-right">
                    <div className="text-xl font-bold text-foreground">
                      Jami: {formatCurrency(currentProducts.reduce((sum, product) => sum + product.total, 0))}
                    </div>
                  </div>
                </div>
              )}

              <Button
                onClick={handleAddList}
                className="w-full bg-red-600 hover:bg-red-700 transition-all duration-200 transform hover:scale-105"
                disabled={currentProducts.length === 0 || !newList.whoWrote}
              >
                Ro'yxatni saqlash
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
              placeholder="Mijoz ismi, telefon yoki manzil bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50 border-border text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
            />
          </div>
        </CardContent>
      </Card>

      <div className="block lg:hidden">
        <div className="space-y-4">
          {filteredLists.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </div>
      </div>

      <div className="hidden lg:block">
        <Card className="bg-card/50 border-border backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center">
              <List className="w-5 h-5 mr-2" />
              Ro'yxatlar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="text-muted-foreground">Mijoz</TableHead>
                  <TableHead className="text-muted-foreground">Manzil</TableHead>
                  <TableHead className="text-muted-foreground">Sana</TableHead>
                  <TableHead className="text-muted-foreground">Turi</TableHead>
                  <TableHead className="text-muted-foreground">Mahsulotlar</TableHead>
                  <TableHead className="text-muted-foreground">Jami summa</TableHead>
                  <TableHead className="text-muted-foreground">Kim yozdi</TableHead>
                  <TableHead className="text-muted-foreground">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLists.map((list) => (
                  <TableRow key={list.id} className="border-border hover:bg-accent/50 transition-colors duration-200">
                    <TableCell>
                      <div>
                        <div className="font-medium text-foreground">{list.clientName}</div>
                        <div className="text-sm text-muted-foreground">{list.clientPhone}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground">{list.address}</TableCell>
                    <TableCell className="text-foreground">{list.date}</TableCell>
                    <TableCell>
                      <Badge variant={list.customerType === "retail" ? "default" : "secondary"}>
                        {list.customerType === "retail" ? "Chakana" : "Ulgurji"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-foreground">{list.products.length} ta</TableCell>
                    <TableCell className="text-foreground font-medium">{formatCurrency(list.totalAmount)}</TableCell>
                    <TableCell className="text-foreground">{list.whoWrote}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            const listData = await fetchListById(list.id)
                            if (listData) {
                              setSelectedList(listData)
                              setIsViewDialogOpen(true)
                            }
                          }}
                          className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handlePrint(list)}
                          className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200"
                        >
                          <Printer className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            const listData = await fetchListById(list.id)
                            if (listData) {
                              setSelectedList(listData)
                              setEditList({
                                clientName: listData.clientName,
                                clientPhone: listData.clientPhone,
                                address: listData.address,
                                whoWrote: listData.whoWrote,
                                customerType: listData.customerType,
                              })
                              setEditProducts([...listData.products])
                              setIsEditDialogOpen(true)
                            }
                          }}
                          className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteConfirm({ open: true, listId: list.id })}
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
          </CardContent>
        </Card>
      </div>

      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-4xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>Ro'yxat tafsilotlari</DialogTitle>
          </DialogHeader>
          {selectedList && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Mijoz ismi</Label>
                  <p className="text-foreground font-medium">{selectedList.clientName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Telefon</Label>
                  <p className="text-foreground">{selectedList.clientPhone}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Manzil</Label>
                  <p className="text-foreground">{selectedList.address}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Mijoz turi</Label>
                  <p className="text-foreground">{selectedList.customerType === "retail" ? "Chakana" : "Ulgurji"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Kim yozdi</Label>
                  <p className="text-foreground">{selectedList.whoWrote}</p>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">Mahsulotlar</h3>
                <Table>
                  <TableHeader>
                    <TableRow className="border-border">
                      <TableHead className="text-muted-foreground">Mahsulot</TableHead>
                      <TableHead className="text-muted-foreground">Narx</TableHead>
                      <TableHead className="text-muted-foreground">Miqdor</TableHead>
                      <TableHead className="text-muted-foreground">Jami</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedList.products.map((product) => (
                      <TableRow key={product.id} className="border-border">
                        <TableCell className="text-foreground">{product.name}</TableCell>
                        <TableCell className="text-foreground">{formatCurrency(product.price)}</TableCell>
                        <TableCell className="text-foreground">{product.quantity}</TableCell>
                        <TableCell className="text-foreground font-medium">{formatCurrency(product.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="mt-4 text-right border-t border-border pt-4">
                  <div className="text-2xl font-bold text-foreground">
                    Jami: {formatCurrency(selectedList.totalAmount)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => selectedList && handlePrint(selectedList)}
                  className="bg-green-600 hover:bg-green-700 transition-all duration-200 transform hover:scale-105"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Chop etish
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-4xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>Ro'yxatni tahrirlash</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editClientName">Mijoz ismi</Label>
                <Input
                  id="editClientName"
                  value={editList.clientName}
                  onChange={(e) => setEditList({ ...editList, clientName: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Mijoz ismini kiriting"
                />
              </div>
              <div>
                <Label htmlFor="editClientPhone">Mijoz telefoni</Label>
                <Input
                  id="editClientPhone"
                  value={editList.clientPhone}
                  onChange={(e) => setEditList({ ...editList, clientPhone: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="+998901234567"
                />
              </div>
              <div>
                <Label htmlFor="editAddress">Manzil</Label>
                <Input
                  id="editAddress"
                  value={editList.address}
                  onChange={(e) => setEditList({ ...editList, address: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Mijoz manzili"
                />
              </div>
              <div>
                <Label htmlFor="editCustomerType">Mijoz turi</Label>
                <Select
                  value={editList.customerType}
                  onValueChange={(value: "retail" | "wholesale") => setEditList({ ...editList, customerType: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="retail">Chakana</SelectItem>
                    <SelectItem value="wholesale">Ulgurji</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="editWhoWrote">Kim yozdi</Label>
                <Select
                  value={editList.whoWrote}
                  onValueChange={(value) => setEditList({ ...editList, whoWrote: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Ishchi tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {workers.map((worker) => (
                      <SelectItem key={worker.id} value={worker.name}>
                        {worker.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h3 className="text-lg font-semibold text-foreground mb-4">Mahsulot qo'shish</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <Label htmlFor="editProductName">Mahsulot nomi</Label>
                  <Select
                    value={editProduct.name}
                    onValueChange={(value) => setEditProduct({ ...editProduct, name: value })}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Mahsulot tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.name}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="editProductQuantity">Miqdor</Label>
                  <Input
                    id="editProductQuantity"
                    type="number"
                    value={editProduct.quantity}
                    onChange={(e) => setEditProduct({ ...editProduct, quantity: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label>Narx</Label>
                  <div className="p-2 bg-accent/20 rounded border text-sm text-muted-foreground">
                    {editProduct.name && products.find((p) => p.name === editProduct.name)
                      ? formatCurrency(
                          editList.customerType === "retail"
                            ? products.find((p) => p.name === editProduct.name)!.retailPrice
                            : products.find((p) => p.name === editProduct.name)!.wholesalePrice,
                        )
                      : "Mahsulot tanlang"}
                  </div>
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={addEditProduct}
                    className="w-full bg-blue-600 hover:bg-blue-700 transition-all duration-200 transform hover:scale-105"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Qo'shish
                  </Button>
                </div>
              </div>
            </div>

            {editProducts.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">Mahsulotlar ro'yxati</h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border">
                        <TableHead className="text-muted-foreground">Mahsulot</TableHead>
                        <TableHead className="text-muted-foreground">Narx</TableHead>
                        <TableHead className="text-muted-foreground">Miqdor</TableHead>
                        <TableHead className="text-muted-foreground">Jami</TableHead>
                        <TableHead className="text-muted-foreground">Amallar</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editProducts.map((product) => (
                        <TableRow key={product.id} className="border-border">
                          <TableCell className="text-foreground">{product.name}</TableCell>
                          <TableCell className="text-foreground">{formatCurrency(product.price)}</TableCell>
                          <TableCell className="text-foreground">{product.quantity}</TableCell>
                          <TableCell className="text-foreground font-medium">{formatCurrency(product.total)}</TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeEditProduct(product.id)}
                              className="text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="mt-4 text-right">
                  <div className="text-xl font-bold text-foreground">
                    Jami: {formatCurrency(editProducts.reduce((sum, product) => sum + product.total, 0))}
                  </div>
                </div>
              </div>
            )}

            <Button
              onClick={handleEditList}
              className="w-full bg-yellow-600 hover:bg-yellow-700 transition-all duration-200 transform hover:scale-105"
              disabled={editProducts.length === 0 || !editList.whoWrote}
            >
              O'zgarishlarni saqlash
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm({ open, listId: null })}
        onConfirm={() => deleteConfirm.listId && handleDelete(deleteConfirm.listId)}
        title="Ro'yxatni o'chirish"
        description="Bu ro'yxatni o'chirishni xohlaysizmi? Bu amalni bekor qilib bo'lmaydi."
      />
    </div>
  )
}