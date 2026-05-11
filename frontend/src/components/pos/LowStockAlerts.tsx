import { Card } from "@/components/ui/card";
import { AlertTriangle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";

type LowStockAlertsProps = {
  data?: Array<{
    name: string;
    stock: number;
    reorder?: number;
    status?: string;
  }>;
};

const defaultItems = [
  { name: "Olive Oil 500ml", stock: 4, threshold: 20, status: "Critical" },
  { name: "Brown Rice 2kg", stock: 9, threshold: 25, status: "Low" },
  { name: "Greek Yogurt", stock: 6, threshold: 30, status: "Critical" },
  { name: "Tomato Paste", stock: 12, threshold: 40, status: "Low" },
];

export function LowStockAlerts({ data }: LowStockAlertsProps) {
  const items = (data || defaultItems).map((item) => ({
    name: item.name,
    stock: item.stock,
    threshold: item.reorder || 20,
    status: item.status || (item.stock === 0 ? "Critical" : "Low"),
  }));
  return (
    <Card className="border-border/60 bg-card p-4 shadow-card-soft">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15 text-warning">
            <AlertTriangle className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">Low stock</h3>
            <p className="text-xs text-muted-foreground">Reorder soon</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5">
          Manage
        </Button>
      </div>

      <ul className="mt-3 space-y-2">
        {items.map((i) => (
          <li
            key={i.name}
            className="flex items-center justify-between rounded-lg border border-border/60 bg-background/50 p-2.5 transition-colors hover:border-primary/40"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Package className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">{i.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {i.stock} of {i.threshold} units in stock
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                i.status === "Critical"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-warning/15 text-warning-foreground"
              }`}
            >
              {i.status}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
