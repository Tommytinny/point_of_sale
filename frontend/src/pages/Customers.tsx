import { useMemo, useState } from "react";
import { Search, UserPlus, Mail, Phone, Star, Users, TrendingUp, Crown, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useCustomers, useSettings, getCurrencySymbol, type Customer } from "@/lib/posStore";

type Tier = "VIP" | "Loyal" | "Regular" | "New";

const tierStyles: Record<Tier, string> = {
  VIP: "bg-secondary/15 text-secondary border-secondary/30",
  Loyal: "bg-primary/10 text-primary border-primary/20",
  Regular: "bg-muted text-foreground border-border",
  New: "bg-success/10 text-success border-success/20",
};

type FormState = {
  name: string;
  email: string;
  phone: string;
  tier: Tier;
};

const empty: FormState = { name: "", email: "", phone: "", tier: "Regular" };

const PAGE_SIZE = 6;

const Customers = () => {
  const [customers, setCustomers] = useCustomers();
  const [settings] = useSettings();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null);

  const filtered = useMemo(
    () =>
      customers.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.email.toLowerCase().includes(search.toLowerCase()) ||
          c.id.toLowerCase().includes(search.toLowerCase()),
      ),
    [search, customers],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const paginated = filtered.slice(pageStart, pageEnd);
  const showingStart = filtered.length === 0 ? 0 : pageStart + 1;
  const showingEnd = Math.min(pageEnd, filtered.length);

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  const stats = useMemo(() => {
    const total = customers.length;
    const vip = customers.filter((c) => c.tier === "VIP").length;
    const ltv = customers.reduce((s, c) => s + c.spent, 0);
    return [
      { label: "Total customers", value: total, icon: Users, accent: "text-primary bg-primary/10" },
      { label: "VIP members", value: vip, icon: Crown, accent: "text-secondary bg-secondary/15" },
      { label: "Lifetime revenue", value: `${currencySymbol}${ltv.toFixed(0)}`, icon: TrendingUp, accent: "text-success bg-success/10" },
      { label: "Total visits", value: customers.reduce((s, c) => s + c.visits, 0), icon: Star, accent: "text-primary bg-primary/10" },
    ];
  }, [customers, currencySymbol]);

  const initials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("");

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({ name: c.name, email: c.email, phone: c.phone, tier: c.tier });
    setOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      return toast.error("Customer name is required");
    }

    if (editing) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editing.id
            ? { ...c, name: form.name, email: form.email, phone: form.phone, tier: form.tier }
            : c
        )
      );
      toast.success("Customer updated");
    } else {
      const newCustomer: Customer = {
        id: `C-${Date.now()}`,
        name: form.name,
        email: form.email,
        phone: form.phone,
        tier: form.tier,
        visits: 0,
        spent: 0,
      };
      setCustomers((prev) => [...prev, newCustomer]);
      toast.success("Customer created");
    }
    setOpen(false);
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    setCustomers((prev) => prev.filter((c) => c.id !== confirmDelete.id));
    toast.success("Customer deleted");
    setConfirmDelete(null);
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}
          <main className="flex h-screen min-h-0 flex-col gap-6 overflow-hidden p-4 md:p-6 animate-fade-in">
            <div className="shrink-0 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground">Customers</h1>
                <p className="text-sm text-muted-foreground">
                  Loyalty members and walk-in regulars across all stores.
                </p>
              </div>
              <Button onClick={openCreate} className="gap-2 bg-gradient-gold text-primary-foreground shadow-gold">
                <UserPlus className="h-4 w-4" />
                Add customer
              </Button>
            </div>

            <div className="shrink-0 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {stats.map((s) => (
                <Card key={s.label} className="border-border p-4 shadow-card-soft">
                    <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.accent}`}>
                        <s.icon className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
                        <p className="font-display text-lg font-semibold text-foreground">{s.value}</p>
                    </div>
                    </div>
                </Card>
              ))}
            </div>

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="shrink-0 flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
                <div className="relative md:w-80">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email or ID…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="h-10 rounded-full pl-9"
                  />
                </div>
                <Badge variant="outline" className="self-start md:self-auto">
                  {filtered.length} of {customers.length} customers
                </Badge>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Customer</TableHead>
                      <TableHead className="px-6">Tier</TableHead>
                      <TableHead className="px-6">Email</TableHead>
                      <TableHead className="px-6">Phone</TableHead>
                      {/*<TableHead className="px-6 text-right">Visits</TableHead>
                      <TableHead className="px-6 text-right">Lifetime spend</TableHead>*/}
                      <TableHead className="px-6 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="px-6">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs font-semibold">
                                {initials(c.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="leading-tight">
                              <p className="text-sm font-medium text-foreground">{c.name}</p>
                              <p className="text-[11px] text-muted-foreground">{c.id}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-6">
                          <Badge variant="outline" className={tierStyles[c.tier]}>
                            {c.tier}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6">
                          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Mail className="h-3 w-3" />
                              {c.email}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-6">
                          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3" />
                              {c.phone}
                            </span>
                          </div>
                        </TableCell>
                        {/*<TableCell className="px-6 text-right font-medium">{c.visits}</TableCell>
                        <TableCell className="px-6 text-right font-semibold text-foreground">
                          {currencySymbol}{c.spent.toFixed(2)}
                        </TableCell>*/}
                        <TableCell className="px-6 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(c)} title="Edit">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setConfirmDelete(c)}
                              title="Delete"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="px-6 h-24 text-center text-sm text-muted-foreground">
                          No customers found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="shrink-0 flex flex-col gap-3 border-t border-border p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {showingStart}-{showingEnd} of {filtered.length} customers
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <span className="min-w-16 text-center">
                    Page {currentPage} of {pageCount}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
                    disabled={currentPage === pageCount}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          </main>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit customer" : "Add customer"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update customer information."
                : "Create a new customer record."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="name">Customer name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Linda Park"
                maxLength={60}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="e.g. linda@mail.com"
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. +234 555 123 4567"
                maxLength={20}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tier">Tier</Label>
              <Select
                value={form.tier}
                onValueChange={(v) => setForm({ ...form, tier: v as Tier })}
              >
                <SelectTrigger id="tier">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VIP">VIP</SelectItem>
                  <SelectItem value="Loyal">Loyal</SelectItem>
                  <SelectItem value="Regular">Regular</SelectItem>
                  <SelectItem value="New">New</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-gradient-gold text-primary-foreground shadow-gold">
              {editing ? "Save changes" : "Create customer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this customer?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{confirmDelete?.name}</span> will be permanently removed. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
};

export default Customers;
