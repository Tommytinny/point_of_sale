import { useMemo, useState } from "react";
import {
  Search,
  Filter,
  Download,
  Eye,
  MoreHorizontal,
  Receipt,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Calendar,
  X,
  Printer,
} from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOrders, useSettings, getCurrencySymbol, formatRelative, type Order, type OrderStatus } from "@/lib/posStore";
// @ts-ignore
import Barcode from "react-barcode";
import { toast } from "sonner";

const STATUS_FILTERS: ("all" | OrderStatus)[] = ["all", "completed", "pending", "refunded", "cancelled"];
const PAGE_SIZE = 10;

const statusStyles: Record<OrderStatus, string> = {
  completed: "bg-success/15 text-success border-success/20",
  pending: "bg-secondary/15 text-secondary border-secondary/30",
  refunded: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/15 text-destructive border-destructive/20",
};

const Orders = () => {
  const [orders] = useOrders();
  const [settings] = useSettings();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Order | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  const printReceipt = async (order: Order) => {
    try {
      if (!window.posApi?.print?.receipt) {
        console.error("Print API not available");
        toast.error("Printing is not available on this device.");
        return;
      }

      const receiptData = {
        id: order.id,
        items: order.lines.map(line => ({
          name: line.name,
          price: line.price,
          qty: line.qty,
        })),
        storeName: settings?.store_name,
        storeAddress: settings?.store_address,
        phone: settings?.phone,
        email: settings?.email,
        receiptFooter: settings?.receipt_footer,
        currencySymbol: currencySymbol,
        subtotal: order.subtotal,
        discount: order.discount,
        tax: order.tax,
        total: order.total,
        method: order.payment,
        date: new Date(order.date).toLocaleString(),
        customer: order.customer,
        cashier: order.cashier,
      };

      await window.posApi.print.receipt(receiptData);
      toast.success("Receipt printed successfully!");
    } catch (error) {
      console.error("Error printing receipt:", error);
      toast.error("Failed to print receipt. Please try again.");
    }
  };

  const filtered = useMemo(
    () =>
      orders.filter(
        (o) =>
          (filter === "all" || o.status === filter) &&
          (o.id.toLowerCase().includes(search.toLowerCase()) ||
            o.customer.toLowerCase().includes(search.toLowerCase()) ||
            o.cashier.toLowerCase().includes(search.toLowerCase())) &&
          (!selectedDate || new Date(o.date).toDateString() === new Date(selectedDate).toDateString()),
      ),
    [search, filter, orders, selectedDate],
  );

  const totals = useMemo(() => {
    const completed = filtered.filter((o) => o.status === "completed");
    return {
      total: filtered.length,
      revenue: completed.reduce((s, o) => s + o.total, 0),
      pending: filtered.filter((o) => o.status === "pending").length,
      refunded: filtered.filter((o) => o.status === "refunded").length,
    };
  }, [filtered]);

  const stats = [
    { label: "Total orders", value: totals.total, icon: Receipt, accent: "text-primary bg-primary/10" },
    { label: "Revenue", value: `${currencySymbol}${totals.revenue.toFixed(2)}`, icon: TrendingUp, accent: "text-success bg-success/10" },
    { label: "Pending", value: totals.pending, icon: Clock, accent: "text-secondary bg-secondary/15" },
    { label: "Refunded", value: totals.refunded, icon: XCircle, accent: "text-destructive bg-destructive/10" },
  ];

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const paginated = filtered.slice(pageStart, pageEnd);
  const showingStart = filtered.length === 0 ? 0 : pageStart + 1;
  const showingEnd = Math.min(pageEnd, filtered.length);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar /> */}
          <main className="flex h-[calc(100vh-1rem)] min-h-0 flex-col gap-4 overflow-hidden p-4 md:p-5 animate-fade-in">
            <div className="shrink-0 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h1 className="font-display text-2xl font-semibold text-foreground">Orders</h1>
                <p className="text-sm text-muted-foreground">
                  Track every transaction across all registers and shifts.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setPage(1);
                  }}
                  className="w-40 h-9"
                />
                {selectedDate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedDate("");
                      setPage(1);
                    }}
                    className="h-9 w-9 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="shrink-0 grid grid-cols-2 gap-3 lg:grid-cols-4">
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

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-border py-2 shadow-card-soft">
              <div className="shrink-0 flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by order ID or customer…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="h-10 rounded-full border-border bg-muted/40 pl-10"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {STATUS_FILTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setFilter(s);
                        setPage(1);
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                        filter === s
                          ? "bg-primary text-primary-foreground shadow-elegant"
                          : "bg-muted text-muted-foreground hover:bg-muted/70"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  <Button variant="outline" size="sm" className="h-9 gap-2 rounded-full">
                    <Filter className="h-3.5 w-3.5" /> More
                  </Button>
                  <Button variant="outline" size="sm" className="h-9 gap-2 rounded-full">
                    <Download className="h-3.5 w-3.5" /> Export
                  </Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-auto px-2">
                <Table className="min-w-[920px]">
                  <TableHeader>
                    <TableRow className="sticky top-0 z-10 border-border bg-card hover:bg-card">
                      <TableHead className="text-xs uppercase tracking-wider">Order</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Customer</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Items</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Total</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Payment</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Cashier</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider">Date</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((o) => (
                      <TableRow key={o.id} className="border-border">
                        <TableCell className="font-mono text-xs font-medium text-primary">{o.id}</TableCell>
                        <TableCell className="text-sm">{o.customer}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{o.items}</TableCell>
                        <TableCell className="font-display font-semibold">{currencySymbol}{o.total.toFixed(2)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{o.payment}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize ${statusStyles[o.status]}`}>
                            {o.status === "completed" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{o.cashier}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatRelative(o.date)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {/*<Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setActive(o)}>
                              <Eye className="h-4 w-4" />
                            </Button>*/}
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => printReceipt(o)}>
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                          No orders match your filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="shrink-0 flex flex-col gap-3 border-t border-border p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {showingStart}-{showingEnd} of {filtered.length} orders
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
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

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Order {active?.id}</DialogTitle>
          </DialogHeader>
          {active && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 p-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Customer</p>
                  <p className="font-medium">{active.customer}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Cashier</p>
                  <p className="font-medium">{active.cashier}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Payment</p>
                  <p className="font-medium">{active.payment}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Status</p>
                  <Badge variant="outline" className={`capitalize ${statusStyles[active.status]}`}>{active.status}</Badge>
                </div>
              </div>
              {active.lines.length > 0 && (
                <div className="space-y-1 rounded-xl border border-border p-3 font-mono text-xs">
                  {active.lines.map((l) => (
                    <div key={l.id} className="flex justify-between">
                      <span>{l.qty} × {l.name}</span>
                      <span>{currencySymbol}{(l.price * l.qty).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-1 rounded-xl bg-gradient-emerald-deep p-3 text-primary-foreground">
                <div className="flex justify-between text-xs"><span>Subtotal</span><span>{currencySymbol}{active.subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-xs"><span>Tax</span><span>{currencySymbol}{active.tax.toFixed(2)}</span></div>
                <div className="flex justify-between font-display text-lg font-semibold"><span>Total</span><span>{currencySymbol}{active.total.toFixed(2)}</span></div>
              </div>
              <div className="flex flex-col items-center justify-center gap-2">
                <p className="text-[10px] text-muted-foreground">Scan code</p>
                {/* @ts-ignore */}
                <Barcode
                  value={active.id}
                  format="CODE128"
                  width={2}
                  height={80}
                  displayValue={true}
                  fontOptions="bold"
                  font="monospace"
                  textAlign="center"
                  textPosition="bottom"
                  textMargin={2}
                  fontSize={14}
                  background="#ffffff"
                  lineColor="#000000"
                  margin={5}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};

export default Orders;
