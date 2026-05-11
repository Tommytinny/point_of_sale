import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, Banknote, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

type RecentTransactionsProps = {
  data?: Array<{
    id: string;
    customer: string;
    items: number;
    total: number;
    payment: "Cash" | "POS" | "Transfer";
    date: string;
    status: "Paid" | "Refunded" | "Pending" | "Cancelled";
  }>;
  currency?: string;
};

const defaultTransactions = [
  { id: "#TXN-10428", customer: "Walk-in #214", items: 12, amount: 84.5, method: "card", time: "2 min ago", status: "Paid" },
  { id: "#TXN-10427", customer: "Linda Okafor", items: 6, amount: 32.1, method: "mobile", time: "5 min ago", status: "Paid" },
  { id: "#TXN-10426", customer: "Walk-in #213", items: 3, amount: 14.2, method: "cash", time: "8 min ago", status: "Paid" },
  { id: "#TXN-10425", customer: "Kwame Asante", items: 21, amount: 156.9, method: "card", time: "11 min ago", status: "Paid" },
  { id: "#TXN-10424", customer: "Walk-in #212", items: 8, amount: 41.75, method: "cash", time: "14 min ago", status: "Refunded" },
  { id: "#TXN-10423", customer: "Naledi Botha", items: 15, amount: 102.4, method: "mobile", time: "19 min ago", status: "Paid" },
];

const methodIcon = { card: CreditCard, cash: Banknote, mobile: Smartphone } as const;

export function RecentTransactions({ data, currency = "$" }: RecentTransactionsProps) {
  const transactions = (data || defaultTransactions).map((t) => {
    const time = new Date(t.date);
    const now = new Date();
    const diff = Math.floor((now.getTime() - time.getTime()) / 60000);
    const timeStr = diff < 1 ? "Just now" : diff < 60 ? `${diff}m ago` : `${Math.floor(diff / 60)}h ago`;
    
    return {
      id: t.id,
      customer: t.customer,
      items: t.items,
      amount: t.total,
      method: t.payment === "Cash" ? "cash" : t.payment === "POS" ? "card" : "mobile",
      time: timeStr,
      status: t.status,
    };
  });
  return (
    <Card className="border-border/60 bg-card p-4 shadow-card-soft">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-foreground">Recent transactions</h3>
          <p className="text-xs text-muted-foreground">Live feed from all open registers</p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full">
          Export CSV
        </Button>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-xs">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="pb-3 font-medium">Order</th>
              <th className="pb-3 font-medium">Customer</th>
              <th className="pb-3 font-medium">Items</th>
              <th className="pb-3 font-medium">Method</th>
              <th className="pb-3 font-medium">Time</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {transactions.map((t) => {
              const Icon = methodIcon[t.method as keyof typeof methodIcon];
              return (
                <tr key={t.id} className="group transition-colors hover:bg-muted/40">
                  <td className="py-2.5 font-mono text-xs text-foreground">{t.id}</td>
                  <td className="py-2.5 text-foreground">{t.customer}</td>
                  <td className="py-2.5 text-muted-foreground">{t.items}</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Icon className="h-3.5 w-3.5" />
                      <span className="capitalize">{t.method}</span>
                    </span>
                  </td>
                  <td className="py-2.5 text-muted-foreground">{t.time}</td>
                  <td className="py-2.5">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "rounded-full border-0 px-2 py-0.5 text-[10px] font-medium",
                        t.status === "Paid"
                          ? "bg-success/10 text-success"
                          : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {t.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right font-display font-semibold text-foreground">
                    {currency}{t.amount.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
