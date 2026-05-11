import { Card } from "@/components/ui/card";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

type CategoryBreakdownProps = {
  data?: Array<{ name: string; value: number; color: string }>;
};

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  const chartData = data || [
    { name: "Fresh Produce", value: 32, color: "hsl(158 84% 17%)" },
    { name: "Beverages", value: 24, color: "hsl(160 60% 30%)" },
    { name: "Bakery", value: 18, color: "hsl(44 54% 54%)" },
    { name: "Dairy & Eggs", value: 14, color: "hsl(40 70% 48%)" },
    { name: "Household", value: 12, color: "hsl(150 18% 70%)" },
  ];

  const total = chartData.reduce((s, d) => s + d.value, 0);
  const totalPercent = total > 0 ? 100 : 0;
  return (
    <Card className="border-border/60 bg-card p-4 shadow-card-soft">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-foreground">Sales by category</h3>
          <p className="text-xs text-muted-foreground">Share of revenue today</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <div className="relative h-[140px] w-[140px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                innerRadius={44}
                outerRadius={66}
                paddingAngle={3}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="font-display text-lg font-semibold text-foreground">{totalPercent}%</span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          {chartData.map((d) => (
            <div key={d.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                <span className="text-foreground">{d.name}</span>
              </div>
              <span className="font-medium text-muted-foreground">
                {total > 0 ? Math.round((d.value / total) * 100) : 0}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
