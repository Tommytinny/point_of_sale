import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type TopProductsProps = {
  data?: Array<{
    name: string;
    sku?: string;
    units: number;
    revenue: number;
    share: number;
    emoji?: string;
  }>;
  currency?: string;
};

const defaultProducts = [
  { name: "Organic Bananas", sku: "PRD-001", units: 421, revenue: 1264, share: 92, emoji: "🍌" },
  { name: "Whole Milk 1L", sku: "PRD-014", units: 318, revenue: 1112, share: 78, emoji: "🥛" },
  { name: "Sourdough Loaf", sku: "PRD-022", units: 264, revenue: 1056, share: 70, emoji: "🍞" },
  { name: "Free-Range Eggs (12)", sku: "PRD-031", units: 219, revenue: 985, share: 62, emoji: "🥚" },
  { name: "Avocado Hass", sku: "PRD-008", units: 198, revenue: 891, share: 55, emoji: "🥑" },
  { name: "Sparkling Water 6pk", sku: "PRD-047", units: 172, revenue: 774, share: 48, emoji: "💧" },
];

export function TopProducts({ data, currency = "$" }: TopProductsProps) {
  const products = data || defaultProducts;
  return (
    <Card className="border-border/60 bg-card p-4 shadow-card-soft">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-foreground">Top selling products</h3>
          <p className="text-xs text-muted-foreground">Best performers in the last 24 hours</p>
        </div>
        <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5">
          View all
        </Button>
      </div>

      <div className="mt-3 space-y-2.5">
        {products.map((p, i) => (
          <div key={p.sku} className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-base">
              {p.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-xs font-medium text-foreground">
                  <span className="mr-2 text-xs text-muted-foreground">#{i + 1}</span>
                  {p.name}
                </p>
                <span className="text-xs text-muted-foreground">{p.units} units</span>
              </div>
              <div className="mt-1.5">
                <Progress
                  value={p.share}
                  className="h-1.5 bg-muted [&>div]:bg-gradient-primary"
                />
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-xs font-semibold text-foreground">{currency}{p.revenue.toLocaleString()}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">revenue</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
