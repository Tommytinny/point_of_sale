import { DollarSign, ShoppingBag, Users, TrendingUp, Plus, Download, CheckCircle2 } from "lucide-react";
import { useMemo, useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { StatCard } from "@/components/pos/StatCard";
import { SalesChart } from "@/components/pos/SalesChart";
import { CategoryBreakdown } from "@/components/pos/CategoryBreakdown";
import { TopProducts } from "@/components/pos/TopProducts";
import { RecentTransactions } from "@/components/pos/RecentTransactions";
import { LowStockAlerts } from "@/components/pos/LowStockAlerts";
import { useOrders, useProducts, useCategories, useSettings, getCurrencySymbol } from "@/lib/posStore";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

const Index = () => {
  const [orders] = useOrders();
  const [products] = useProducts();
  const [categories] = useCategories();
  const [settings] = useSettings();

  const [active, setActive] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState("7D");

  const getDaysFromPeriod = (period: string) => {
    switch (period) {
      case "7D": return 7;
      case "30D": return 30;
      case "90D": return 90;
      case "1Y": return 365;
      default: return 7;
    }
  };

  // Calculate metrics from real data
  const metrics = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysOrders = orders.filter((order) => {
      const orderDate = new Date(order.date);
      orderDate.setHours(0, 0, 0, 0);
      return orderDate.getTime() === today.getTime() && order.status === "completed";
    });

    const totalRevenue = todaysOrders.reduce((sum, order) => sum + order.total, 0);
    const transactionCount = todaysOrders.length;
    const avgBasket = transactionCount > 0 ? totalRevenue / transactionCount : 0;
    const totalItems = todaysOrders.reduce((sum, order) => sum + order.items, 0);
    const lowStockCount = products.filter((p) => p.stock <= p.reorder).length;

    // Sales chart data
    const days = getDaysFromPeriod(selectedPeriod);
    const chartData = Array.from({ length: days }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (days - 1 - i));
      date.setHours(0, 0, 0, 0);

      const dayOrders = orders.filter((order) => {
        const orderDate = new Date(order.date);
        orderDate.setHours(0, 0, 0, 0);
        return orderDate.getTime() === date.getTime() && order.status === "completed";
      });

      return {
        day: days <= 7 ? date.toLocaleDateString("en-US", { weekday: "short" }) : date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        sales: dayOrders.reduce((sum, order) => sum + order.total, 0),
        orders: dayOrders.length,
      };
    });

    // Category breakdown
    const getCategoryStats = (categoryName: string) => {
    const categoryProducts = products.filter((p) => p.category === categoryName);
    const productCount = categoryProducts.length;
    
    // Calculate actual revenue from completed orders this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const revenue = orders
      .filter(order => order.status === 'completed' && new Date(order.date) >= oneWeekAgo)
      .reduce((sum, order) => {
        const categoryOrderLines = order.lines.filter(line => {
          const product = products.find(p => p.id === line.id);
          return product?.category === categoryName;
        });
        return sum + categoryOrderLines.reduce((lineSum, line) => lineSum + (line.price * line.qty), 0);
      }, 0);
    
    return { productCount, revenue };
  };
    const color = ["hsl(158 84% 17%)", "hsl(160 60% 30%)", "hsl(44 54% 54%)", "hsl(40 70% 48%)", "hsl(150 18% 70%)"];
    const categoryData = categories
      .map((cat, key) => ({
        name: cat.name,
        value: getCategoryStats(cat.name).revenue,
        color: color[key % color.length],
      }))
      .sort((a, b) => b.value - a.value);

    // Top products by revenue
    const topProds = products
      .map((p) => {
        const sold = todaysOrders.reduce((sum, order) => {
          const line = order.lines.find((l) => l.id === p.id);
          return sum + (line?.qty || 0);
        }, 0);
        return {
          ...p,
          units: sold,
          revenue: sold * p.price,
          share: Math.min(100, (sold * p.price) / (totalRevenue || 1) * 100),
        };
      })
      .filter((p) => p.units > 0)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    // Low stock items
    const lowStock = products
      .filter((p) => p.stock <= p.reorder)
      .map((p) => ({
        ...p,
        status: p.stock === 0 ? "Critical" : "Low",
      }))
      .sort((a, b) => a.stock - b.stock);

    return {
      totalRevenue,
      transactionCount,
      avgBasket,
      totalItems,
      lowStockCount,
      chartData,
      categoryData,
      topProds,
      lowStock,
    };
  }, [orders, products, categories, selectedPeriod]);

  const statusStyles = {
    completed: "text-green-700 bg-green-50 border-green-200",
    pending: "text-yellow-700 bg-yellow-50 border-yellow-200",
    cancelled: "text-red-700 bg-red-50 border-red-200",
  };

  const formatRelative = (date) => formatDistanceToNow(new Date(date), { addSuffix: true });

  const filtered = orders.filter((o) => o.status === "completed");
  const paginated = filtered.slice(0, 5);
  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />

        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}

          <main className="h-[calc(100vh-1rem)] overflow-y-auto px-4 py-4 md:px-6 md:py-5 animate-fade-in">
            {/* Hero greeting */}
            {/*<section className="mb-4 overflow-hidden rounded-xl bg-gradient-emerald-deep p-4 md:p-5 shadow-elegant relative">
              <div className="absolute inset-0 opacity-30 pointer-events-none"
                   style={{
                     backgroundImage: "radial-gradient(circle at 90% 20%, hsl(44 54% 54% / 0.4), transparent 50%), radial-gradient(circle at 10% 80%, hsl(160 60% 30% / 0.4), transparent 50%)"
                   }} />
              <div className="relative flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-secondary">
                    Tuesday · 26 April
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl md:text-3xl font-semibold text-primary-foreground text-balance">
                    Good morning, Amara 👋
                  </h1>
                  <p className="mt-1.5 max-w-lg text-xs text-primary-foreground/70">
                    Here's how Branch 04 is performing today. Sales are up <span className="font-semibold text-secondary">18.4%</span> versus the same time yesterday.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="rounded-full border-primary-foreground/20 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                    <Download className="h-4 w-4" />
                    Export report
                  </Button>
                  <Button size="sm" className="rounded-full bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-90">
                    <Plus className="h-4 w-4" />
                    New sale
                  </Button>
                </div>
              </div>
            </section>*/}
            <div className="pb-4">
              <h1 className="font-display text-xl font-semibold text-foreground">Sales Dashboard</h1>
              <p className="text-xs text-muted-foreground">
                Monitor today&apos;s revenue, orders, inventory alerts, and recent transactions.
              </p>
            </div>

            {/* KPI grid */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Revenue"
                value={`${settings?.currency_type === "NGN" ? "₦" : "$"}${metrics.totalRevenue.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
                delta={0}
                sublabel={`${metrics.transactionCount} today`}
                icon={DollarSign}
                accent="primary"
              />
              <StatCard
                label="Transactions"
                value={metrics.transactionCount.toString()}
                delta={0}
                sublabel={`${metrics.totalItems} items sold`}
                icon={ShoppingBag}
                accent="gold"
              />
              <StatCard
                label="Avg. Basket"
                value={`${settings?.currency_type === "NGN" ? "₦" : "$"}${metrics.avgBasket.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
                delta={0}
                sublabel={metrics.transactionCount > 0 ? `${(metrics.totalItems / metrics.transactionCount).toFixed(1)} items / order` : "No orders"}
                icon={TrendingUp}
                accent="success"
              />
              <StatCard
                label="Low Stock Items"
                value={metrics.lowStockCount.toString()}
                delta={0}
                sublabel={`${products.length} total products`}
                icon={Users}
                accent="muted"
              />
            </section>

            {/* Chart + category */}
            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SalesChart data={metrics.chartData} currency={getCurrencySymbol(settings?.currency_type || "USD")} selectedPeriod={selectedPeriod} onPeriodChange={setSelectedPeriod} />
              </div>
              <CategoryBreakdown data={metrics.categoryData} />
            </section>

            {/* Top products + low stock */}
            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <TopProducts data={metrics.topProds} currency={getCurrencySymbol(settings?.currency_type || "USD")} />
              </div>
              <LowStockAlerts data={metrics.lowStock} />
            </section>

            {/* Transactions */}
            <section className="mt-4">
              
              <div className="min-h-0 flex-1 overflow-auto px-2">
                <div className="flex items-center justify-between bg-card p-4 shadow-card-soft rounded-tl-lg rounded-tr-lg">
                <div>
                  <h3 className="font-display text-base font-semibold text-foreground">Recent transactions</h3>
                  <p className="text-xs text-muted-foreground">Live feed from all open registers</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full">
                  Export CSV
                </Button>
              </div>
                <Table className="min-w-[920px] bg-card">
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
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((o) => (
                      <TableRow key={o.id} className="border-border bg-card">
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
                      </TableRow>
                    ))}
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                          No orders match your filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            <footer className="mt-6 pb-4 text-center text-xs text-muted-foreground">
              {settings?.store_name || "POS"} · Branch 04 · Last sync {new Date().toLocaleTimeString()}
            </footer>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Index;
