// pages/companies/index.tsx
"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import axios, { AxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus, Building2, Search, Edit, Trash2, CreditCard, History, FileText } from "lucide-react";
import { useAuth } from "@/context/authContext";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import { memo } from "react";

interface PaymentHistory {
  id: number;
  amount: number;
  type: "payment" | "debt";
  date: string;
  recorded_by: string;
}

interface Company {
  id: number;
  name: string;
  supervisorName: string;
  supervisorPhone: string;
  agentName: string;
  agentPhone: string;
  deliveryName: string;
  deliveryPhone: string;
  terminals: string[];
  availableDay: string;
  account: number;
  accountType: "debt" | "prepaid";
  paymentHistory: PaymentHistory[];
}

interface ApiFirm {
  id: number;
  name: string;
  supervisor: string;
  s_phone: string;
  agent: string;
  a_phone: string;
  currier: string;
  c_phone: string;
  humo: boolean;
  uzcard: boolean;
  day: string;
  debt: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  firm_debts?: { id: number; firm_id: string; amount: string; status: "berdi" | "oldi"; recorded_by: string; created_at: string; updated_at: string }[];
}

const API_BASE_URL = "https://adminapi.jasur-savdo.uz/api";

const CompanyCard = memo(({ company, onPayment, onHistory, onEdit, onDelete, onInvoices }: {
  company: Company;
  onPayment: () => void;
  onHistory: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onInvoices: () => void;
}) => (
  <Card className="bg-card/50 border-border backdrop-blur-sm hover:bg-card/70 transition-all duration-300 transform hover:scale-[1.02] animate-in fade-in-0">
    <CardContent className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground text-lg">{company.name}</h3>
          <div className="flex space-x-1">
            {company.terminals.map((terminal) => (
              <Badge key={terminal} variant="outline" className="text-xs">
                {terminal}
              </Badge>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div>
            <p className="text-sm text-muted-foreground">SuperVazir:</p>
            <p className="text-foreground font-medium">{company.supervisorName}</p>
            <p className="text-sm text-muted-foreground">{company.supervisorPhone}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Agent:</p>
            <p className="text-foreground">{company.agentName}</p>
            <p className="text-sm text-muted-foreground">{company.agentPhone}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Dastavchik:</p>
            <p className="text-foreground">{company.deliveryName}</p>
            <p className="text-sm text-muted-foreground">{company.deliveryPhone}</p>
          </div>
        </div>
        <div className={`p-3 rounded-lg ${company.account < 0 ? "bg-red-500/10" : "bg-green-500/10"}`}>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground text-sm">Hisob:</span>
            <span className={`font-bold text-lg ${company.account < 0 ? "text-red-500" : "text-green-500"}`}>
              {company.account < 0 ? "-" : "+"}
              {new Intl.NumberFormat("uz-UZ").format(Math.abs(company.account))} so'm
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{company.account < 0 ? "Qarz" : "Oldindan to'lov"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={onPayment}
            className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200 flex-1"
          >
            <CreditCard className="w-4 h-4 mr-1" />
            To'lov/Qarz
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onHistory}
            className="text-purple-500 hover:text-purple-400 hover:bg-purple-500/10 transition-all duration-200"
          >
            <History className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onInvoices}
            className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
          >
            <FileText className="w-4 h-4" />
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
    </CardContent>
  </Card>
));

CompanyCard.displayName = "CompanyCard";

export default function CompaniesPage() {
  const { token, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; companyId: number | null }>({ open: false, companyId: null });
  const [isLoading, setIsLoading] = useState(false);

  const [newCompany, setNewCompany] = useState({
    name: "",
    supervisorName: "",
    supervisorPhone: "",
    agentName: "",
    agentPhone: "",
    deliveryName: "",
    deliveryPhone: "",
    terminals: [] as string[],
    availableDay: "",
  });

  const [editCompany, setEditCompany] = useState({
    name: "",
    supervisorName: "",
    supervisorPhone: "",
    agentName: "",
    agentPhone: "",
    deliveryName: "",
    deliveryPhone: "",
    terminals: [] as string[],
    availableDay: "",
  });

  const [paymentData, setPaymentData] = useState({
    amount: "",
    status: "berdi" as "berdi" | "oldi",
    recorded_by: "Nodirbek",
  });

  const weekDays = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
  const hasFetched = useRef(false);

  const mapFirmToCompany = useCallback((firm: ApiFirm): Company => {
    const debtAmount = parseInt(firm.debt) || 0;
    const firmDebts = Array.isArray(firm.firm_debts) ? firm.firm_debts : [];
    const latestDebtStatus = firmDebts.length > 0 ? firmDebts[0].status : "oldi";
    return {
      id: firm.id,
      name: firm.name,
      supervisorName: firm.supervisor,
      supervisorPhone: firm.s_phone,
      agentName: firm.agent,
      agentPhone: firm.a_phone,
      deliveryName: firm.currier,
      deliveryPhone: firm.c_phone,
      terminals: [firm.humo && "Humo", firm.uzcard && "Uzcard"].filter(Boolean) as string[],
      availableDay: firm.day,
      account: debtAmount * (latestDebtStatus === "oldi" ? -1 : 1),
      accountType: latestDebtStatus === "oldi" ? "debt" : "prepaid",
      paymentHistory: firmDebts.map((debt) => ({
        id: debt.id,
        amount: parseInt(debt.amount) || 0,
        type: debt.status === "oldi" ? "debt" : "payment",
        date: debt.created_at ? debt.created_at.split("T")[0] : "N/A",
        recorded_by: debt.recorded_by || "N/A",
      })),
    };
  }, []);

  const fetchCompanies = useCallback(async () => {
    if (!token || !isAuthenticated || hasFetched.current) {
      if (!token || !isAuthenticated) {
        toast({
          title: "Xatolik",
          description: "Avtorizatsiya tokeni topilmadi",
          variant: "destructive",
        });
      }
      return;
    }
    hasFetched.current = true;
    setIsLoading(true);
    try {
      const response = await axios.get<{ data: ApiFirm[] }>(`${API_BASE_URL}/firms`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" },
      });
      if (response.status !== 200) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      const mappedCompanies: Company[] = response.data.data
        .filter((firm) => !firm.is_deleted)
        .map(mapFirmToCompany);
      setCompanies(mappedCompanies);
    } catch (err) {
      console.error("Fetch companies error:", {
        message: (err as AxiosError).message,
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "Firmalarni yuklashda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [token, isAuthenticated, toast, mapFirmToCompany]);

  const fetchCompanyHistory = useCallback(async (companyId: number) => {
    if (!token || !isAuthenticated) {
      toast({
        title: "Xatolik",
        description: "Avtorizatsiya tokeni topilmadi",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.get<{ firm: ApiFirm }>(`${API_BASE_URL}/firms/${companyId}`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" },
      });
      if (response.status !== 200) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      const updatedCompany = mapFirmToCompany(response.data.firm);
      setCompanies((prev) =>
        prev.map((company) =>
          company.id === companyId ? { ...company, paymentHistory: updatedCompany.paymentHistory, account: updatedCompany.account, accountType: updatedCompany.accountType } : company
        )
      );
      setSelectedCompany((prev) => (prev && prev.id === companyId ? { ...prev, paymentHistory: updatedCompany.paymentHistory, account: updatedCompany.account, accountType: updatedCompany.accountType } : prev));
    } catch (err) {
      console.error("Fetch company history error:", {
        message: (err as AxiosError).message,
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "To'lov tarixini yuklashda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [token, isAuthenticated, toast, mapFirmToCompany]);

  const handleAddCompany = useCallback(async () => {
    if (!newCompany.name || !newCompany.supervisorName || !newCompany.availableDay) {
      toast({
        title: "Xatolik",
        description: "Firma nomi, rahbar ismi va mavjud kun majburiy",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/firms`,
        {
          name: newCompany.name,
          supervisor: newCompany.supervisorName,
          s_phone: newCompany.supervisorPhone || "",
          agent: newCompany.agentName || "",
          a_phone: newCompany.agentPhone || "",
          currier: newCompany.deliveryName || "",
          c_phone: newCompany.deliveryPhone || "",
          humo: newCompany.terminals.includes("Humo"),
          uzcard: newCompany.terminals.includes("Uzcard"),
          day: newCompany.availableDay,
          debt: "0",
          recorded_by: "Admin",
        },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" } },
      );
      if (response.status !== 201) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      hasFetched.current = false;
      await fetchCompanies();
      setNewCompany({
        name: "",
        supervisorName: "",
        supervisorPhone: "",
        agentName: "",
        agentPhone: "",
        deliveryName: "",
        deliveryPhone: "",
        terminals: [],
        availableDay: "",
      });
      setIsAddDialogOpen(false);
      toast({ title: "Muvaffaqiyat", description: "Firma muvaffaqiyatli qo'shildi" });
    } catch (err) {
      console.error("Add company error:", {
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "Firma qo'shishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [newCompany, token, toast, fetchCompanies]);

  const handleEditCompany = useCallback(async () => {
    if (!selectedCompany || !editCompany.name || !editCompany.supervisorName || !editCompany.availableDay) {
      toast({
        title: "Xatolik",
        description: "Firma nomi, rahbar ismi va mavjud kun majburiy",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.put(
        `${API_BASE_URL}/firms/${selectedCompany.id}`,
        {
          name: editCompany.name,
          supervisor: editCompany.supervisorName,
          s_phone: editCompany.supervisorPhone || "",
          agent: editCompany.agentName || "",
          a_phone: editCompany.agentPhone || "",
          currier: editCompany.deliveryName || "",
          c_phone: editCompany.deliveryPhone || "",
          humo: editCompany.terminals.includes("Humo"),
          uzcard: editCompany.terminals.includes("Uzcard"),
          day: editCompany.availableDay,
          debt: selectedCompany.account.toString(),
          recorded_by: "Admin",
        },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" } },
      );
      if (response.status !== 200) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      hasFetched.current = false;
      await fetchCompanies();
      setEditCompany({
        name: "",
        supervisorName: "",
        supervisorPhone: "",
        agentName: "",
        agentPhone: "",
        deliveryName: "",
        deliveryPhone: "",
        terminals: [],
        availableDay: "",
      });
      setIsEditDialogOpen(false);
      setSelectedCompany(null);
      toast({ title: "Muvaffaqiyat", description: "Firma muvaffaqiyatli yangilandi" });
    } catch (err) {
      console.error("Edit company error:", {
        message: (err as AxiosError).message,
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "Firma yangilashda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [editCompany, selectedCompany, token, toast, fetchCompanies]);

  const handlePayment = useCallback(async () => {
    if (!selectedCompany || !paymentData.amount || isNaN(Number(paymentData.amount)) || Number(paymentData.amount) <= 0) {
      toast({
        title: "Xatolik",
        description: "To'lov yoki qarz miqdori kiritilishi kerak, raqam bo'lishi va 0 dan katta bo'lishi lozim",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/firms/${selectedCompany.id}/change-debt`,
        {
          debt: paymentData.amount,
          status: paymentData.status,
          recorded_by: paymentData.recorded_by,
        },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" } },
      );
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      hasFetched.current = false;
      await fetchCompanies();
      setPaymentData({ amount: "", status: "berdi", recorded_by: "Nodirbek" });
      setIsPaymentDialogOpen(false);
      toast({
        title: "Muvaffaqiyat",
        description: paymentData.status === "berdi" ? "To'lov muvaffaqiyatli qaydnoma qilindi" : "Qarz muvaffaqiyatli qo'shildi",
      });
    } catch (err) {
      console.error("Payment error:", {
        message: (err as AxiosError).message,
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "To'lov/qarzni qaydnoma qilishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [paymentData, selectedCompany, token, toast, fetchCompanies]);

  const handleDelete = useCallback(async (companyId: number) => {
    setIsLoading(true);
    try {
      const response = await axios.delete(`${API_BASE_URL}/firms/${companyId}`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-TOKEN": "" },
      });
      if (response.status !== 200) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      hasFetched.current = false;
      await fetchCompanies();
      setDeleteConfirm({ open: false, companyId: null });
      toast({ title: "Muvaffaqiyat", description: "Firma muvaffaqiyatli o'chirildi" });
    } catch (err) {
      console.error("Delete company error:", {
        message: (err as AxiosError).message,
        response: (err as AxiosError).response?.data,
        status: (err as AxiosError).response?.status,
      });
      toast({
        title: "Xatolik",
        description: (err as AxiosError).message || "Firma o'chirishda xatolik yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [token, toast, fetchCompanies]);

  const handleTerminalChange = useCallback((terminal: string, checked: boolean, isEdit: boolean = false) => {
    const setFunction = isEdit ? setEditCompany : setNewCompany;
    setFunction((prev) => ({
      ...prev,
      terminals: checked ? [...prev.terminals, terminal] : prev.terminals.filter((t) => t !== terminal),
    }));
  }, []);

  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat("uz-UZ").format(Math.abs(amount)) + " so'm";
  }, []);

  const filteredCompanies = useMemo(() => {
    return companies.filter(
      (company) =>
        company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.supervisorName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [companies, searchTerm]);

  const handleOpenHistoryDialog = useCallback((company: Company) => {
    setSelectedCompany(company);
    fetchCompanyHistory(company.id);
    setIsHistoryDialogOpen(true);
  }, [fetchCompanyHistory]);

  const handleOpenInvoices = useCallback((companyId: number) => {
    router.push(`/companies/${companyId}/invoices`);
  }, [router]);

  if (token && isAuthenticated && !hasFetched.current) {
    fetchCompanies();
  }

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500">
      {isLoading && <p className="text-muted-foreground">Yuklanmoqda...</p>}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Firmalar</h1>
          <p className="text-muted-foreground mt-1">Kompaniyalar ma'lumotlari boshqaruvi</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white transform hover:scale-105 transition-all duration-200 shadow-lg w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Yangi firma
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
            <DialogHeader>
              <DialogTitle>Yangi firma qo'shish</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="companyName">Firma nomi</Label>
                <Input
                  id="companyName"
                  value={newCompany.name}
                  onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Firma nomini kiriting"
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="supervisorName">SuperVazir ismi</Label>
                  <Input
                    id="supervisorName"
                    value={newCompany.supervisorName}
                    onChange={(e) => setNewCompany({ ...newCompany, supervisorName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="SuperVazir ismi"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="supervisorPhone">SuperVazir telefoni</Label>
                  <Input
                    id="supervisorPhone"
                    value={newCompany.supervisorPhone}
                    onChange={(e) => setNewCompany({ ...newCompany, supervisorPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="agentName">Agent ismi</Label>
                  <Input
                    id="agentName"
                    value={newCompany.agentName}
                    onChange={(e) => setNewCompany({ ...newCompany, agentName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Agent ismi"
                  />
                </div>
                <div>
                  <Label htmlFor="agentPhone">Agent telefoni</Label>
                  <Input
                    id="agentPhone"
                    value={newCompany.agentPhone}
                    onChange={(e) => setNewCompany({ ...newCompany, agentPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="deliveryName">Dastavchik ismi</Label>
                  <Input
                    id="deliveryName"
                    value={newCompany.deliveryName}
                    onChange={(e) => setNewCompany({ ...newCompany, deliveryName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Dastavchik ismi"
                  />
                </div>
                <div>
                  <Label htmlFor="deliveryPhone">Dastavchik telefoni</Label>
                  <Input
                    id="deliveryPhone"
                    value={newCompany.deliveryPhone}
                    onChange={(e) => setNewCompany({ ...newCompany, deliveryPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div>
                <Label>Terminal turlari</Label>
                <div className="flex space-x-4 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="uzcard"
                      checked={newCompany.terminals.includes("Uzcard")}
                      onCheckedChange={(checked) => handleTerminalChange("Uzcard", checked as boolean)}
                    />
                    <Label htmlFor="uzcard">Uzcard</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="humo"
                      checked={newCompany.terminals.includes("Humo")}
                      onCheckedChange={(checked) => handleTerminalChange("Humo", checked as boolean)}
                    />
                    <Label htmlFor="humo">Humo</Label>
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="availableDay">Mavjud kun</Label>
                <Select
                  value={newCompany.availableDay}
                  onValueChange={(value) => setNewCompany({ ...newCompany, availableDay: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Kunni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {weekDays.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAddCompany}
                className="w-full bg-red-600 hover:bg-red-700 transition-all duration-200 transform hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? "Qo'shilyapti..." : "Qo'shish"}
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
              placeholder="Firma nomi yoki rahbar ismi bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50 border-border text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
            />
          </div>
        </CardContent>
      </Card>
      <div className="block lg:hidden">
        <div className="space-y-4">
          {filteredCompanies.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              onPayment={() => {
                setSelectedCompany(company);
                setIsPaymentDialogOpen(true);
              }}
              onHistory={() => handleOpenHistoryDialog(company)}
              onInvoices={() => handleOpenInvoices(company.id)}
              onEdit={() => {
                setSelectedCompany(company);
                setEditCompany({
                  name: company.name,
                  supervisorName: company.supervisorName,
                  supervisorPhone: company.supervisorPhone,
                  agentName: company.agentName,
                  agentPhone: company.agentPhone,
                  deliveryName: company.deliveryName,
                  deliveryPhone: company.deliveryPhone,
                  terminals: company.terminals,
                  availableDay: company.availableDay,
                });
                setIsEditDialogOpen(true);
              }}
              onDelete={() => setDeleteConfirm({ open: true, companyId: company.id })}
            />
          ))}
        </div>
      </div>
      <div className="hidden lg:block">
        <Card className="bg-card/50 border-border backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center">
              <Building2 className="w-5 h-5 mr-2" />
              Firmalar ro'yxati
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="text-muted-foreground">Firma</TableHead>
                  <TableHead className="text-muted-foreground">SuperVazir</TableHead>
                  <TableHead className="text-muted-foreground">Agent</TableHead>
                  <TableHead className="text-muted-foreground">Dastavchik</TableHead>
                  <TableHead className="text-muted-foreground">Terminallar</TableHead>
                  <TableHead className="text-muted-foreground">Kun</TableHead>
                  <TableHead className="text-muted-foreground">Hisob</TableHead>
                  {/* <TableHead className="text-muted-foreground">Amallar</TableHead> */}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCompanies.map((company) => (
                  <TableRow key={company.id} className="border-border hover:bg-accent/50 transition-colors duration-200">
                    <TableCell>
                      <div className="font-medium text-foreground">{company.name}</div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="text-foreground">{company.supervisorName}</div>
                        <div className="text-sm text-muted-foreground">{company.supervisorPhone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="text-foreground">{company.agentName}</div>
                        <div className="text-sm text-muted-foreground">{company.agentPhone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="text-foreground">{company.deliveryName}</div>
                        <div className="text-sm text-muted-foreground">{company.deliveryPhone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        {company.terminals.map((terminal) => (
                          <Badge key={terminal} variant="outline" className="text-xs">
                            {terminal}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground">{company.availableDay}</TableCell>
                    <TableCell>
                      <div className={`font-medium ${company.account < 0 ? "text-red-500" : "text-green-500"}`}>
                        {company.account < 0 ? "-" : "+"}
                        {formatCurrency(company.account)}
                      </div>
                      <div className="text-xs text-muted-foreground">{company.account < 0 ? "Qarz" : "Oldindan to'lov"}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedCompany(company);
                            setIsPaymentDialogOpen(true);
                          }}
                          className="text-green-500 hover:text-green-400 hover:bg-green-500/10 transition-all duration-200"
                        >
                          <CreditCard className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenHistoryDialog(company)}
                          className="text-purple-500 hover:text-purple-400 hover:bg-purple-500/10 transition-all duration-200"
                        >
                          <History className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenInvoices(company.id)}
                          className="text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-200"
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedCompany(company);
                            setEditCompany({
                              name: company.name,
                              supervisorName: company.supervisorName,
                              supervisorPhone: company.supervisorPhone,
                              agentName: company.agentName,
                              agentPhone: company.agentPhone,
                              deliveryName: company.deliveryName,
                              deliveryPhone: company.deliveryPhone,
                              terminals: company.terminals,
                              availableDay: company.availableDay,
                            });
                            setIsEditDialogOpen(true);
                          }}
                          className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteConfirm({ open: true, companyId: company.id })}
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
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>Firmani tahrirlash</DialogTitle>
          </DialogHeader>
          {selectedCompany && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="editCompanyName">Firma nomi</Label>
                <Input
                  id="editCompanyName"
                  value={editCompany.name}
                  onChange={(e) => setEditCompany({ ...editCompany, name: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Firma nomini kiriting"
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editSupervisorName">SuperVazir ismi</Label>
                  <Input
                    id="editSupervisorName"
                    value={editCompany.supervisorName}
                    onChange={(e) => setEditCompany({ ...editCompany, supervisorName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Rahbar ismi"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="editSupervisorPhone">SuperVazir telefoni</Label>
                  <Input
                    id="editSupervisorPhone"
                    value={editCompany.supervisorPhone}
                    onChange={(e) => setEditCompany({ ...editCompany, supervisorPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editAgentName">Agent ismi</Label>
                  <Input
                    id="editAgentName"
                    value={editCompany.agentName}
                    onChange={(e) => setEditCompany({ ...editCompany, agentName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Agent ismi"
                  />
                </div>
                <div>
                  <Label htmlFor="editAgentPhone">Agent telefoni</Label>
                  <Input
                    id="editAgentPhone"
                    value={editCompany.agentPhone}
                    onChange={(e) => setEditCompany({ ...editCompany, agentPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editDeliveryName">Dastavchik ismi</Label>
                  <Input
                    id="editDeliveryName"
                    value={editCompany.deliveryName}
                    onChange={(e) => setEditCompany({ ...editCompany, deliveryName: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="Dastavchik ismi"
                  />
                </div>
                <div>
                  <Label htmlFor="editDeliveryPhone">Dastavchik telefoni</Label>
                  <Input
                    id="editDeliveryPhone"
                    value={editCompany.deliveryPhone}
                    onChange={(e) => setEditCompany({ ...editCompany, deliveryPhone: e.target.value })}
                    className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                    placeholder="+998901234567"
                  />
                </div>
              </div>
              <div>
                <Label>Terminal turlari</Label>
                <div className="flex space-x-4 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="editUzcard"
                      checked={editCompany.terminals.includes("Uzcard")}
                      onCheckedChange={(checked) => handleTerminalChange("Uzcard", checked as boolean, true)}
                    />
                    <Label htmlFor="editUzcard">Uzcard</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="editHumo"
                      checked={editCompany.terminals.includes("Humo")}
                      onCheckedChange={(checked) => handleTerminalChange("Humo", checked as boolean, true)}
                    />
                    <Label htmlFor="editHumo">Humo</Label>
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="editAvailableDay">Mavjud kun</Label>
                <Select
                  value={editCompany.availableDay}
                  onValueChange={(value) => setEditCompany({ ...editCompany, availableDay: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Kunni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {weekDays.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleEditCompany}
                className="w-full bg-yellow-600 hover:bg-yellow-700 transition-all duration-200 transform hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? "Yangilanmoqda..." : "Yangilash"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-md animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle>To'lov yoki Qarz qo'shish</DialogTitle>
          </DialogHeader>
          {selectedCompany && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Firma</p>
                <p className="font-medium text-foreground">{selectedCompany.name}</p>
                <p className="text-sm text-muted-foreground mt-2">Joriy hisob</p>
                <p className={`text-xl font-bold ${selectedCompany.account < 0 ? "text-red-500" : "text-green-500"}`}>
                  {selectedCompany.account < 0 ? "-" : "+"}
                  {formatCurrency(selectedCompany.account)}
                </p>
              </div>
              <div>
                <Label htmlFor="paymentAmount">Miqdor</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  min="1"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                  className="bg-background border-border transition-all duration-200 focus:ring-2 focus:ring-red-500/20"
                  placeholder="Miqdorni kiriting"
                  required
                />
              </div>
              <div>
                <Label htmlFor="paymentStatus">Holat</Label>
                <Select
                  value={paymentData.status}
                  onValueChange={(value: "berdi" | "oldi") => setPaymentData({ ...paymentData, status: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Holatni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="berdi">To'lov</SelectItem>
                    <SelectItem value="oldi">Qarz</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="recordedBy">Kim yozdi</Label>
                <Select
                  value={paymentData.recorded_by}
                  onValueChange={(value) => setPaymentData({ ...paymentData, recorded_by: value })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Kim yozdi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nodirbek">Nodirbek</SelectItem>
                    <SelectItem value="Jasurbek">Jasurbek</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handlePayment}
                className="w-full bg-green-600 hover:bg-green-700 transition-all duration-200 transform hover:scale-105"
                disabled={!paymentData.amount || isLoading}
              >
                {isLoading ? "Tasdiqlanmoqda..." : "Tasdiqlash"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <History className="w-5 h-5 mr-2" />
              To'lov tarixi
            </DialogTitle>
          </DialogHeader>
          {selectedCompany && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/20 rounded-lg">
                <h3 className="text-lg font-bold text-foreground">{selectedCompany.name}</h3>
                <p className="text-muted-foreground">To'lov va qarz tarixi</p>
              </div>
              <div className="space-y-3">
                {selectedCompany.paymentHistory.length > 0 ? (
                  selectedCompany.paymentHistory.map((payment) => (
                    <div
                      key={payment.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 hover:scale-[1.02] ${
                        payment.type === "debt" ? "bg-red-500/10 border-red-500/20" : "bg-green-500/10 border-green-500/20"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${payment.type === "debt" ? "bg-red-500" : "bg-green-500"}`} />
                        <div>
                          <p className="font-medium text-foreground">{payment.type === "debt" ? "Qarz olindi" : "To'lov qilindi"}</p>
                          <p className="text-sm text-muted-foreground">Kim yozdi: {payment.recorded_by}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${payment.type === "debt" ? "text-red-500" : "text-green-500"}`}>
                          {payment.type === "debt" ? "-" : "+"}
                          {formatCurrency(payment.amount)}
                        </p>
                        <p className="text-sm text-muted-foreground">{payment.date}</p>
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
      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm({ open, companyId: null })}
        onConfirm={() => deleteConfirm.companyId && handleDelete(deleteConfirm.companyId)}
        title="Firmani o'chirish"
        description="Bu firmani o'chirishni xohlaysizmi? Bu amalni bekor qilib bo'lmaydi."
      />
    </div>
  );
}