"use client";

import { useState, useEffect, useCallback, useMemo, memo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, UserCheck, Search, Edit, Trash2, DollarSign, Loader2, History } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/authContext";
import { useToast } from "@/hooks/use-toast";

interface Payment {
  id: number;
  worker_id: number;
  amount: number;
  status: "oldi" | "berdi";
  created_at: string;
  updated_at: string;
}

interface Employee {
  id: number;
  name: string;
  phone: string;
  amount: string;
  day: string;
  status: "ishlayabdi" | "ishlamaydi";
  summa: number;
  image?: string | null;
  created_at: string;
  updated_at: string;
  pays?: Payment[];
}

interface ApiResponse<T> {
  status?: string;
  message?: string;
  worker?: T;
  pay?: Payment;
}

type WorkersResponse = Employee[];

const API_BASE_URL = "https://adminapi.jasur-savdo.uz/api";

const EmployeeCard = memo(({ employee, onEdit, onPayment, onHistory, onDelete }: {
  employee: Employee;
  onEdit: () => void;
  onPayment: () => void;
  onHistory: () => void;
  onDelete: () => void;
}) => (
  <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300 transform hover:scale-[1.02]">
    <CardContent className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground text-lg truncate">{employee.name}</h3>
          <Badge variant={employee.status === "ishlayabdi" ? "default" : "secondary"}>
            {employee.status === "ishlayabdi" ? "Ishlamoqda" : "Ishlamaydi"}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Telefon:</p>
            <p className="text-foreground font-medium truncate">{employee.phone}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Kunlik maosh:</p>
            <p className="text-foreground font-medium">{employee.amount} so'm</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Boshlagan sana:</p>
            {/* <p className="text-foreground font-medium">{formatDate(employee.day)}</p> */}
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Jami summa:</p>
            {/* <p className="text-green-500 font-bold text-lg">{formatCurrency(employee.summa || 0)}</p> */}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={onEdit}
            className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200 flex-1"
          >
            <Edit className="w-4 h-4 mr-1" />
            Tahrirlash
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onPayment}
            className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200 flex-1"
          >
            <DollarSign className="w-4 h-4 mr-1" />
            To'lov
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onHistory}
            className="text-purple-500 hover:text-purple-400 hover:bg-purple-500/10 transition-all duration-200"
          >
            <History className="w-4 h-4" />
            Tarix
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
    </CardContent>
  </Card>
));

EmployeeCard.displayName = "EmployeeCard";

export default function EmployeesPage() {
  const { token, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; employeeId: number | null }>({
    open: false,
    employeeId: null,
  });
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const [newEmployee, setNewEmployee] = useState({
    name: "",
    phone: "",
    amount: "",
    day: "",
    image: null as File | null,
  });

  const [editEmployee, setEditEmployee] = useState({
    name: "",
    phone: "",
    amount: "",
    day: "",
    status: "ishlayabdi" as "ishlayabdi" | "ishlamaydi",
  });

  const [newPayment, setNewPayment] = useState({
    amount: "",
    status: "oldi" as "oldi" | "berdi",
  });

  // Validation functions
  const validatePhone = useCallback((phone: string): boolean => {
    const phoneRegex = /^\+998[0-9]{9}$/;
    return phoneRegex.test(phone);
  }, []);

  const validateAmount = useCallback((amount: string): boolean => {
    const num = Number(amount);
    return !isNaN(num) && num > 0;
  }, []);

  const validateDate = useCallback((date: string): boolean => {
    return !!date && !isNaN(new Date(date).getTime());
  }, []);

  // Formatters
  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat("uz-UZ").format(amount) + " so'm";
  }, []);

  const formatDate = useCallback((dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("uz-UZ");
    } catch {
      return dateString.split("T")[0];
    }
  }, []);

  // Fetch all employees
  const fetchEmployees = useCallback(async () => {
    if (!token || !isAuthenticated) {
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni topilmadi", variant: "destructive" });
      return;
    }
    setPageLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/workers`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`, // Adjusted to single Bearer
          "X-CSRF-TOKEN": "",
        },
      });

      if (response.ok) {
        const data: WorkersResponse = await response.json();
        if (Array.isArray(data)) {
          setEmployees(data);
        } else {
          setEmployees([]);
          toast({
            title: "Xatolik",
            description: "Ishchilar ro'yxati noto'g'ri formatda",
            variant: "destructive",
          });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "Ishchilar ro'yxatini olishda xatolik");
        }
      }
    } catch (error) {
      console.error("fetchEmployees: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "Ishchilar ro'yxatini olishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setPageLoading(false);
    }
  }, [token, isAuthenticated, logout, router, toast]);

  // Fetch single employee with payment history
  const fetchEmployee = useCallback(async (id: number): Promise<Employee | null> => {
    if (!token || !isAuthenticated) {
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni topilmadi", variant: "destructive" });
      return null;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/workers/${id}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "X-CSRF-TOKEN": "",
        },
      });

      if (response.ok) {
        const data: ApiResponse<Employee> = await response.json();
        return data.worker || null;
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        }
        throw new Error(errorData.message || "Ishchi ma'lumotlarini olishda xatolik");
      }
    } catch (error) {
      console.error("fetchEmployee: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "Ishchi ma'lumotlarini olishda xatolik yuz berdi",
        variant: "destructive",
      });
      return null;
    }
  }, [token, isAuthenticated, logout, router, toast]);

  // Fetch employee payment history
  const fetchEmployeeHistory = useCallback(async (employeeId: number) => {
    if (!token || !isAuthenticated) {
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni topilmadi", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/workers/${employeeId}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "X-CSRF-TOKEN": "",
        },
      });

      if (response.ok) {
        const data: ApiResponse<Employee> = await response.json();
        if (data.worker) {
          setEmployees((prev) =>
            prev.map((emp) => (emp.id === employeeId ? { ...emp, pays: data.worker!.pays, summa: data.worker!.summa } : emp))
          );
          setSelectedEmployee((prev) =>
            prev && prev.id === employeeId ? { ...prev, pays: data.worker!.pays, summa: data.worker!.summa } : prev
          );
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "To'lov tarixini olishda xatolik");
        }
      }
    } catch (error) {
      console.error("fetchEmployeeHistory: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "To'lov tarixini olishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [token, isAuthenticated, logout, router, toast]);

  // Handle adding a new employee
  const handleAddEmployee = useCallback(async () => {
    if (!token || !isAuthenticated) {
      logout();
      router.push("/login");
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni topilmadi", variant: "destructive" });
      return;
    }

    if (!newEmployee.name.trim()) {
      toast({ title: "Xatolik", description: "Ishchi ismini kiriting", variant: "destructive" });
      return;
    }

    if (!validatePhone(newEmployee.phone)) {
      toast({ title: "Xatolik", description: "Telefon raqamini to'g'ri formatda kiriting (+998XXXXXXXXX)", variant: "destructive" });
      return;
    }

    if (!validateAmount(newEmployee.amount)) {
      toast({ title: "Xatolik", description: "Kunlik maoshni to'g'ri kiriting (0 dan katta raqam)", variant: "destructive" });
      return;
    }

    if (!validateDate(newEmployee.day)) {
      toast({ title: "Xatolik", description: "Boshlagan sanani to'g'ri tanlang", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", newEmployee.name.trim());
      formData.append("phone", newEmployee.phone.trim());
      formData.append("amount", newEmployee.amount);
      formData.append("day", newEmployee.day);
      if (newEmployee.image) {
        formData.append("image", newEmployee.image);
      }

      const response = await fetch(`${API_BASE_URL}/workers`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data: ApiResponse<Employee> = await response.json();
        if (data.status === "success" && data.worker) {
          setEmployees((prev) => [...prev, data.worker!]);
          setNewEmployee({ name: "", phone: "", amount: "", day: "", image: null });
          setIsAddDialogOpen(false);
          toast({ title: "Muvaffaqiyat", description: "Ishchi muvaffaqiyatli qo'shildi" });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "Ishchi qo'shishda xatolik");
        }
      }
    } catch (error) {
      console.error("handleAddEmployee: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "Ishchi qo'shishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [newEmployee, token, isAuthenticated, validatePhone, validateAmount, validateDate, logout, router, toast]);

  // Handle editing an employee
  const handleEdit = useCallback(async () => {
    if (!selectedEmployee || !token || !isAuthenticated) {
      logout();
      router.push("/login");
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni yoki tanlangan ishchi topilmadi", variant: "destructive" });
      return;
    }

    if (!editEmployee.name.trim()) {
      toast({ title: "Xatolik", description: "Ishchi ismini kiriting", variant: "destructive" });
      return;
    }

    if (!validatePhone(editEmployee.phone)) {
      toast({ title: "Xatolik", description: "Telefon raqamini to'g'ri formatda kiriting (+998XXXXXXXXX)", variant: "destructive" });
      return;
    }

    if (!validateAmount(editEmployee.amount)) {
      toast({ title: "Xatolik", description: "Kunlik maoshni to'g'ri kiriting (0 dan katta raqam)", variant: "destructive" });
      return;
    }

    if (!validateDate(editEmployee.day)) {
      toast({ title: "Xatolik", description: "Boshlagan sanani to'g'ri tanlang", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", editEmployee.name.trim());
      formData.append("phone", editEmployee.phone.trim());
      formData.append("amount", editEmployee.amount);
      formData.append("day", editEmployee.day);
      formData.append("status", editEmployee.status);
      formData.append("_method", "PUT");

      const response = await fetch(`${API_BASE_URL}/workers/${selectedEmployee.id}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data: ApiResponse<Employee> = await response.json();
        if (data.status === "success" && data.worker) {
          setEmployees((prev) => prev.map((emp) => (emp.id === selectedEmployee.id ? data.worker! : emp)));
          setIsEditDialogOpen(false);
          setSelectedEmployee(null);
          toast({ title: "Muvaffaqiyat", description: "Ishchi ma'lumotlari yangilandi" });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "Ma'lumotlarni yangilashda xatolik");
        }
      }
    } catch (error) {
      console.error("handleEdit: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "Ma'lumotlarni yangilashda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [editEmployee, selectedEmployee, token, isAuthenticated, validatePhone, validateAmount, validateDate, logout, router, toast]);

  // Handle adding a payment
  const handleAddPayment = useCallback(async () => {
    if (!selectedEmployee || !token || !isAuthenticated) {
      logout();
      router.push("/login");
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni yoki tanlangan ishchi topilmadi", variant: "destructive" });
      return;
    }

    if (!validateAmount(newPayment.amount)) {
      toast({ title: "Xatolik", description: "Summani to'g'ri kiriting (0 dan katta raqam)", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/workers/${selectedEmployee.id}/pays`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": "",
        },
        body: JSON.stringify({
          amount: parseInt(newPayment.amount),
          status: newPayment.status,
        }),
      });

      if (response.ok) {
        const data: ApiResponse<Employee> = await response.json();
        if (data.status === "success" && data.worker) {
          setEmployees((prev) => prev.map((emp) => (emp.id === selectedEmployee.id ? data.worker! : emp)));
          setSelectedEmployee((prev) => (prev && prev.id === selectedEmployee.id ? data.worker! : prev));
          setNewPayment({ amount: "", status: "oldi" });
          setIsPaymentDialogOpen(false);
          toast({ title: "Muvaffaqiyat", description: "To'lov muvaffaqiyatli qayd etildi" });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "To'lov qayd etishda xatolik");
        }
      }
    } catch (error) {
      console.error("handleAddPayment: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "To'lov qayd etishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [newPayment, selectedEmployee, token, isAuthenticated, validateAmount, logout, router, toast]);

  // Handle deleting an employee
  const handleDelete = useCallback(async (employeeId: number) => {
    if (!token || !isAuthenticated) {
      logout();
      router.push("/login");
      toast({ title: "Xatolik", description: "Avtorizatsiya tokeni topilmadi", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/workers/${employeeId}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "X-CSRF-TOKEN": "",
        },
      });

      if (response.ok) {
        const data: ApiResponse<never> = await response.json();
        if (data.status === "success") {
          setEmployees((prev) => prev.filter((emp) => emp.id !== employeeId));
          setDeleteConfirm({ open: false, employeeId: null });
          toast({ title: "Muvaffaqiyat", description: "Ishchi muvaffaqiyatli o'chirildi" });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && errorData.message?.toLowerCase().includes("unauthenticated")) {
          logout();
          router.push("/login");
          toast({
            title: "Xatolik",
            description: "Sizning sessiyangiz tugadi. Iltimos, qayta kiring.",
            variant: "destructive",
          });
        } else {
          throw new Error(errorData.message || "Ishchini o'chirishda xatolik");
        }
      }
    } catch (error) {
      console.error("handleDelete: Error:", error);
      toast({
        title: "Xatolik",
        description: error instanceof Error ? error.message : "Ishchini o'chirishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [token, isAuthenticated, logout, router, toast]);

  // Handle opening history dialog
  const handleOpenHistoryDialog = useCallback((employee: Employee) => {
    setSelectedEmployee(employee);
    fetchEmployeeHistory(employee.id);
    setIsHistoryDialogOpen(true);
  }, [fetchEmployeeHistory]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    } else if (isAuthenticated && token) {
      fetchEmployees();
    }
  }, [isAuthenticated, isLoading, token, router, fetchEmployees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter(
      (employee) =>
        employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.phone.includes(searchTerm)
    );
  }, [employees, searchTerm]);

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter((e) => e.status === "ishlayabdi").length;
  const totalSalary = employees.reduce((sum, emp) => sum + (emp.summa || 0), 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-red-500" />
          <p className="text-muted-foreground">Autentifikatsiya yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Render nothing while redirecting
  }

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-red-500" />
          <p className="text-muted-foreground">Ishchilar ro'yxati yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Ishchilar</h1>
          <p className="text-muted-foreground mt-1">Xodimlar maosh hisobi</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button
              disabled={loading}
              className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg w-full sm:w-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              Yangi ishchi
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border text-foreground max-w-md">
            <DialogHeader>
              <DialogTitle>Yangi ishchi qo'shish</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="employeeName">Ishchi ismi *</Label>
                <Input
                  id="employeeName"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Ishchi ismini kiriting"
                />
              </div>
              <div>
                <Label htmlFor="phone">Telefon *</Label>
                <Input
                  id="phone"
                  value={newEmployee.phone}
                  onChange={(e) => setNewEmployee({ ...newEmployee, phone: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="+998901234567"
                />
              </div>
              <div>
                <Label htmlFor="dailySalary">Kunlik maosh *</Label>
                <Input
                  id="dailySalary"
                  type="number"
                  min="0"
                  value={newEmployee.amount}
                  onChange={(e) => setNewEmployee({ ...newEmployee, amount: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="50000"
                />
              </div>
              <div>
                <Label htmlFor="startDate">Boshlagan sana *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={newEmployee.day}
                  onChange={(e) => setNewEmployee({ ...newEmployee, day: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                />
              </div>
              <div>
                <Label htmlFor="image">Rasm (ixtiyoriy)</Label>
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewEmployee({ ...newEmployee, image: e.target.files?.[0] || null })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                />
              </div>
              <Button
                onClick={handleAddEmployee}
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700 transition-all duration-200 transform hover:scale-105"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Qo'shilmoqda...
                  </>
                ) : (
                  "Qo'shish"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card className="bg-card/50 border-border backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Ishchi ismi yoki telefon raqami bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50 border-border text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
            />
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50 border-border backdrop-blur-sm transform hover:scale-105 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Jami ishchilar</p>
                <p className="text-2xl font-bold text-foreground">{totalEmployees}</p>
              </div>
              <UserCheck className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border backdrop-blur-sm transform hover:scale-105 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Faol ishchilar</p>
                <p className="text-2xl font-bold text-foreground">{activeEmployees}</p>
              </div>
              <UserCheck className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border backdrop-blur-sm transform hover:scale-105 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Jami maosh</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalSalary)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Empty State */}
      {filteredEmployees.length === 0 && !pageLoading && (
        <Card className="bg-card/50 border-border backdrop-blur-sm">
          <CardContent className="p-8 text-center">
            <UserCheck className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {searchTerm ? "Qidiruv natijasi topilmadi" : "Hali ishchilar yo'q"}
            </h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "Boshqa kalit so'z bilan qidiring" : "Birinchi ishchingizni qo'shing"}
            </p>
            {!searchTerm && (
              <Button
                onClick={() => setIsAddDialogOpen(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ishchi qo'shish
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Mobile Cards View */}
      <div className="block lg:hidden">
        <div className="space-y-4">
          {filteredEmployees.map((employee) => (
            <EmployeeCard
              key={employee.id}
              employee={employee}
              onEdit={async () => {
                setLoading(true);
                const employeeData = await fetchEmployee(employee.id);
                setLoading(false);
                if (employeeData) {
                  setSelectedEmployee(employeeData);
                  setEditEmployee({
                    name: employeeData.name,
                    phone: employeeData.phone,
                    amount: employeeData.amount,
                    day: employeeData.day.split("T")[0],
                    status: employeeData.status,
                  });
                  setIsEditDialogOpen(true);
                }
              }}
              onPayment={() => {
                setSelectedEmployee(employee);
                setIsPaymentDialogOpen(true);
              }}
              onHistory={() => handleOpenHistoryDialog(employee)}
              onDelete={() => setDeleteConfirm({ open: true, employeeId: employee.id })}
            />
          ))}
        </div>
      </div>

      {/* Desktop Table View */}
      {filteredEmployees.length > 0 && (
        <div className="hidden lg:block">
          <Card className="bg-card/50 border-border backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-foreground flex items-center">
                <UserCheck className="w-5 h-5 mr-2" />
                Ishchilar ro'yxati ({filteredEmployees.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border">
                      <TableHead className="text-muted-foreground">Ishchi</TableHead>
                      <TableHead className="text-muted-foreground">Telefon</TableHead>
                      <TableHead className="text-muted-foreground">Kunlik maosh</TableHead>
                      <TableHead className="text-muted-foreground">Boshlagan sana</TableHead>
                      <TableHead className="text-muted-foreground">Jami summa</TableHead>
                      <TableHead className="text-muted-foreground">Holat</TableHead>
                      <TableHead className="text-muted-foreground">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEmployees.map((employee) => (
                      <TableRow
                        key={employee.id}
                        className="border-border hover:bg-accent/50 transition-colors duration-200"
                      >
                        <TableCell>
                          <div className="font-medium text-foreground">{employee.name}</div>
                        </TableCell>
                        <TableCell className="text-foreground">{employee.phone}</TableCell>
                        <TableCell className="text-foreground">{employee.amount} so'm</TableCell>
                        <TableCell className="text-foreground">{formatDate(employee.day)}</TableCell>
                        <TableCell className="text-foreground font-medium">
                          {formatCurrency(employee.summa || 0)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={employee.status === "ishlayabdi" ? "default" : "secondary"}>
                            {employee.status === "ishlayabdi" ? "Ishlamoqda" : "Ishlamaydi"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={loading}
                              onClick={async () => {
                                setLoading(true);
                                const employeeData = await fetchEmployee(employee.id);
                                setLoading(false);
                                if (employeeData) {
                                  setSelectedEmployee(employeeData);
                                  setEditEmployee({
                                    name: employeeData.name,
                                    phone: employeeData.phone,
                                    amount: employeeData.amount,
                                    day: employeeData.day.split("T")[0],
                                    status: employeeData.status,
                                  });
                                  setIsEditDialogOpen(true);
                                }
                              }}
                              className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={loading}
                              onClick={() => {
                                setSelectedEmployee(employee);
                                setIsPaymentDialogOpen(true);
                              }}
                              className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
                            >
                              <DollarSign className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={loading}
                              onClick={() => handleOpenHistoryDialog(employee)}
                              className="text-purple-500 hover:text-purple-400 hover:bg-purple-500/10 transition-all duration-200"
                            >
                              <History className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={loading}
                              onClick={() => setDeleteConfirm({ open: true, employeeId: employee.id })}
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
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md">
          <DialogHeader>
            <DialogTitle>Ishchi ma'lumotlarini tahrirlash</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="editEmployeeName">Ishchi ismi *</Label>
              <Input
                id="editEmployeeName"
                value={editEmployee.name}
                onChange={(e) => setEditEmployee({ ...editEmployee, name: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="Ishchi ismini kiriting"
              />
            </div>
            <div>
              <Label htmlFor="editPhone">Telefon *</Label>
              <Input
                id="editPhone"
                value={editEmployee.phone}
                onChange={(e) => setEditEmployee({ ...editEmployee, phone: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="+998901234567"
              />
            </div>
            <div>
              <Label htmlFor="editDailySalary">Kunlik maosh *</Label>
              <Input
                id="editDailySalary"
                type="number"
                min="0"
                value={editEmployee.amount}
                onChange={(e) => setEditEmployee({ ...editEmployee, amount: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                placeholder="50000"
              />
            </div>
            <div>
              <Label htmlFor="editStartDate">Boshlagan sana *</Label>
              <Input
                id="editStartDate"
                type="date"
                value={editEmployee.day}
                onChange={(e) => setEditEmployee({ ...editEmployee, day: e.target.value })}
                className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
              />
            </div>
            <div>
              <Label htmlFor="editStatus">Holat</Label>
              <Select
                value={editEmployee.status}
                onValueChange={(value: "ishlayabdi" | "ishlamaydi") =>
                  setEditEmployee({ ...editEmployee, status: value })
                }
              >
                <SelectTrigger className="bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ishlayabdi">Ishlamoqda</SelectItem>
                  <SelectItem value="ishlamaydi">Ishlamaydi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleEdit}
              disabled={loading}
              className="w-full bg-yellow-600 hover:bg-yellow-700 transition-all duration-200 transform hover:scale-105"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saqlanmoqda...
                </>
              ) : (
                "Saqlash"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md">
          <DialogHeader>
            <DialogTitle>To'lov qo'shish</DialogTitle>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Ishchi</p>
                <p className="font-medium text-foreground">{selectedEmployee.name}</p>
                <p className="text-sm text-muted-foreground mt-2">Joriy summa</p>
                <p className={`text-xl font-bold ${selectedEmployee.summa < 0 ? "text-red-500" : "text-green-500"}`}>
                  {selectedEmployee.summa < 0 ? "-" : "+"}
                  {formatCurrency(Math.abs(selectedEmployee.summa))}
                </p>
              </div>
              <div>
                <Label htmlFor="paymentAmount">Summa *</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  min="0"
                  value={newPayment.amount}
                  onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="500000"
                />
              </div>
              <div>
                <Label htmlFor="paymentStatus">Holat</Label>
                <Select
                  value={newPayment.status}
                  onValueChange={(value: "oldi" | "berdi") =>
                    setNewPayment({ ...newPayment, status: value })
                  }
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="oldi">Oldi</SelectItem>
                    <SelectItem value="berdi">Berdi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAddPayment}
                disabled={loading || !newPayment.amount}
                className="w-full bg-blue-600 hover:bg-blue-700 transition-all duration-200 transform hover:scale-105"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Qo'shilmoqda...
                  </>
                ) : (
                  "Qo'shish"
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <History className="w-5 h-5 mr-2" />
              To'lov tarixi
            </DialogTitle>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/20 rounded-lg">
                <h3 className="text-lg font-bold text-foreground">{selectedEmployee.name}</h3>
                <p className="text-muted-foreground">To'lov va qarz tarixi</p>
              </div>
              <div className="space-y-3">
                {selectedEmployee.pays && selectedEmployee.pays.length > 0 ? (
                  selectedEmployee.pays.map((payment) => (
                    <div
                      key={payment.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 hover:scale-[1.02] ${
                        payment.status === "oldi" ? "bg-red-500/10 border-red-500/20" : "bg-green-500/10 border-green-500/20"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${payment.status === "oldi" ? "bg-red-500" : "bg-green-500"}`} />
                        <div>
                          <p className="font-medium text-foreground">{payment.status === "oldi" ? "Qarz olindi" : "To'lov qilindi"}</p>
                          <p className="text-sm text-muted-foreground">{formatDate(payment.created_at)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${payment.status === "oldi" ? "text-red-500" : "text-green-500"}`}>
                          {payment.status === "oldi" ? "-" : "+"}
                          {formatCurrency(payment.amount)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Hali to'lov yoki qarz tarixi yo'q</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteConfirm.open} onOpenChange={(open) => setDeleteConfirm({ open, employeeId: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ishchini o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              Bu ishchini o'chirishni xohlaysizmi? Bu amalni bekor qilib bo'lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirm.employeeId && handleDelete(deleteConfirm.employeeId)}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  O'chirilmoqda...
                </>
              ) : (
                "O'chirish"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}