import { useMemo } from "react";
import { Download, TrendingUp, TrendingDown, DollarSign, ShoppingBag, Users, Receipt } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SalesChart } from "@/components/pos/SalesChart";
import { CategoryBreakdown } from "@/components/pos/CategoryBreakdown";
import { TopProducts } from "@/components/pos/TopProducts";
import { useOrders, useProducts, useSettings, getCurrencySymbol } from "@/lib/posStore";

const Reports = () => {
  const [orders] = useOrders();
  const [products] = useProducts();
  const [settings] = useSettings();

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  const metrics = useMemo(() => {
    const completed = orders.filter((o) => o.status === "completed");
    const revenue = completed.reduce((s, o) => s + o.total, 0);
    const items = completed.reduce((s, o) => s + o.items, 0);
    const avg = completed.length ? revenue / completed.length : 0;
    const lowStock = products.filter((p) => p.stock <= p.reorder).length;
    return [
      { label: "Net revenue", value: `${currencySymbol}${revenue.toFixed(2)}`, delta: 12.4, up: true, icon: DollarSign, accent: "text-success bg-success/10" },
      { label: "Items sold", value: items, delta: 8.1, up: true, icon: ShoppingBag, accent: "text-primary bg-primary/10" },
      { label: "Avg basket", value: `${currencySymbol}${avg.toFixed(2)}`, delta: 3.2, up: true, icon: Receipt, accent: "text-secondary bg-secondary/15" },
      { label: "Low stock", value: lowStock, delta: 2.5, up: false, icon: TrendingDown, accent: "text-destructive bg-destructive/10" },
    ];
  }, [orders, products]);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <TopBar />
          <main className="flex-1 space-y-6 p-4 md:p-6 animate-fade-in">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground">Reports & Analytics</h1>
                <p className="text-sm text-muted-foreground">
                  Performance trends, category mix and top movers in real time.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                  <TrendingUp className="mr-1 h-3 w-3" /> Live data
                </Badge>
                <Button variant="outline" className="gap-2">
                  <Download className="h-4 w-4" />
                  Export PDF
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {metrics.map((m) => (
                <Card key={m.label} className="p-5">
                  <div className="flex items-start justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${m.accent}`}>
                      <m.icon className="h-5 w-5" />
                    </div>
                    <span
                      className={`flex items-center gap-1 text-xs font-medium ${
                        m.up ? "text-success" : "text-destructive"
                      }`}
                    >
                      {m.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {m.delta}%
                    </span>
                  </div>
                  <p className="mt-4 text-xs uppercase tracking-widest text-muted-foreground">{m.label}</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-foreground">{m.value}</p>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <SalesChart />
              </div>
              <CategoryBreakdown />
            </div>

            <TopProducts />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Reports;
