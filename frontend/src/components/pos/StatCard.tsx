import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  delta: number;
  sublabel?: string;
  icon: LucideIcon;
  accent?: "primary" | "gold" | "success" | "muted";
}

export function StatCard({ label, value, delta, sublabel, icon: Icon, accent = "primary" }: StatCardProps) {
  const positive = delta >= 0;
  const accentMap = {
    primary: "bg-primary/10 text-primary",
    gold: "bg-secondary/15 text-secondary-foreground",
    success: "bg-success/10 text-success",
    muted: "bg-muted text-muted-foreground",
  };

  return (
    <Card className="group relative overflow-hidden border-border/60 bg-card p-3.5 shadow-card-soft transition-all hover:shadow-elegant hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", accentMap[accent])}>
          <Icon className="h-4 w-4" />
        </div>
        {/*<div
          className={cn(
            "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
            positive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}
        >
          {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(delta)}%
        </div>*/}
      </div>
      <div className="">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground">{value}</p>
        {sublabel && <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p>}
      </div>
    </Card>
  );
}
