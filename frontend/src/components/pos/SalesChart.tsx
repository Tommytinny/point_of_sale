import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type SalesChartProps = {
  data?: Array<{ day: string; sales: number; orders: number }>;
  currency?: string;
  selectedPeriod?: string;
  onPeriodChange?: (period: string) => void;
};

export function SalesChart({ data, currency = "$", selectedPeriod = "7D", onPeriodChange }: SalesChartProps) {
  const chartData = data || [
    { day: "Mon", sales: 4200, orders: 180 },
    { day: "Tue", sales: 5100, orders: 215 },
    { day: "Wed", sales: 4800, orders: 198 },
    { day: "Thu", sales: 6300, orders: 261 },
    { day: "Fri", sales: 8900, orders: 372 },
    { day: "Sat", sales: 11200, orders: 484 },
    { day: "Sun", sales: 9450, orders: 401 },
  ];
  return (
    <Card className="border-border/60 bg-card p-4 shadow-card-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-foreground">Revenue overview</h3>
          <p className="text-xs text-muted-foreground">{selectedPeriod === "7D" ? "Weekly" : selectedPeriod === "30D" ? "Monthly" : selectedPeriod === "90D" ? "Quarterly" : "Yearly"} sales performance across all registers</p>
        </div>
        <div className="flex gap-1 rounded-full bg-muted p-1">
          {["7D", "30D", "90D", "1Y"].map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === selectedPeriod ? "default" : "ghost"}
              onClick={() => onPeriodChange?.(p)}
              className={
                p === selectedPeriod
                  ? "h-7 rounded-full bg-primary px-3 text-xs text-primary-foreground hover:bg-primary/90"
                  : "h-7 rounded-full px-3 text-xs text-muted-foreground hover:bg-background hover:text-foreground"
              }
            >
              {p}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-4">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight text-foreground">{currency}{chartData.reduce((sum, d) => sum + d.sales, 0).toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Total revenue · this {selectedPeriod === "7D" ? "week" : selectedPeriod === "30D" ? "month" : selectedPeriod === "90D" ? "quarter" : "year"}</p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span className="text-muted-foreground">Sales</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
            <span className="text-muted-foreground">Orders</span>
          </span>
        </div>
      </div>

      <div className="mt-4 h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "12px",
                boxShadow: "var(--shadow-elegant)",
                fontSize: "12px",
              }}
              labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="hsl(var(--primary))"
              strokeWidth={2.5}
              fill="url(#salesFill)"
            />
            <Area
              type="monotone"
              dataKey="orders"
              stroke="hsl(var(--secondary))"
              strokeWidth={2}
              fill="url(#ordersFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
