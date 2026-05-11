import { useEffect, useState } from "react";
import { Save, Store, Printer, Percent, Bell, ShieldCheck, CreditCard } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

const Settings = () => {
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [taxRate, setTaxRate] = useState("0");
  const [currency, setCurrency] = useState("USD");
  const [receiptFooter, setReceiptFooter] = useState("");
  const [notifyLowStock, setNotifyLowStock] = useState(true);
  const [notifyOrders, setNotifyOrders] = useState(true);
  const [printAuto, setPrintAuto] = useState(false);
  const [acceptCard, setAcceptCard] = useState(true);
  const [acceptPos, setAcceptPos] = useState(true);
  const [acceptTransfer, setAcceptTransfer] = useState(true);
  const [saving, setSaving] = useState(false);

  const getSettingsApi = () => {
    const settingsApi = window.posApi?.settings;
    if (!settingsApi) {
      toast.error("Settings bridge is not loaded", {
        description: "Restart the Electron app so preload.js exposes settings storage.",
      });
    }
    return settingsApi;
  };

  useEffect(() => {
    let cancelled = false;

    const loadSettings = async () => {
      const settingsApi = window.posApi?.settings;
      if (!settingsApi) return;

      const settings = await settingsApi.get("default");
      if (!settings || cancelled) return;

      setStoreName(settings.store_name);
      setStoreAddress(settings.store_address);
      setStorePhone(settings.phone || "");
      setStoreEmail(settings.email || "");
      setCurrency(settings.currency_type);
      setTaxRate(String(settings.tax_rate));
      setReceiptFooter(settings.receipt_footer);
      setNotifyLowStock(settings.notify_low_stock === 1);
      setNotifyOrders(settings.notify_orders === 1);
      setPrintAuto(settings.print_auto === 1);
      setAcceptCard(settings.accept_card === 1);
      setAcceptPos(settings.accept_pos === 1);
      setAcceptTransfer(settings.accept_transfer === 1);
    };

    void loadSettings().catch((error) => {
      console.error("Failed to load settings", error);
      toast.error("Could not load settings");
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async () => {
    const settingsApi = getSettingsApi();
    if (!settingsApi) {
      return;
    }

    setSaving(true);
    try {
      await settingsApi.update("default", {
        store_name: storeName,
        store_address: storeAddress,
        email: storeEmail,
        phone: storePhone,
        currency_type: currency,
        tax_rate: Number(taxRate) || 0,
        receipt_footer: receiptFooter,
        notify_low_stock: notifyLowStock ? 1 : 0,
        notify_orders: notifyOrders ? 1 : 0,
        print_auto: printAuto ? 1 : 0,
        accept_card: acceptCard ? 1 : 0,
        accept_pos: acceptPos ? 1 : 0,
        accept_transfer: acceptTransfer ? 1 : 0,
      });
      toast.success("Settings saved", { description: "Your preferences have been updated." });
    } catch (error) {
      console.error("Failed to save settings", error);
      toast.error("Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}
          <main className="h-screen min-h-0 space-y-6 overflow-y-auto p-4 md:p-6 animate-fade-in">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground">Settings</h1>
                <p className="text-sm text-muted-foreground">
                  Configure your store, receipts, payments and notifications.
                </p>
              </div>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="gap-2 bg-gradient-gold text-primary-foreground shadow-gold"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Store className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold">Store profile</h2>
                    <p className="text-xs text-muted-foreground">Identity shown on receipts and reports.</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label htmlFor="store">Store name</Label>
                  <Input id="store" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Store address</Label>
                  <Input id="address" value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Store phone</Label>
                  <Input id="phone" value={storePhone} onChange={(e) => setStorePhone(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Store email</Label>
                  <Input id="email" type="email" value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger id="currency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="NGN">NGN</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tax" className="flex items-center gap-1">
                      <Percent className="h-3 w-3" /> Tax rate
                    </Label>
                    <Input id="tax" type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                    <Printer className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold">Receipts & printing</h2>
                    <p className="text-xs text-muted-foreground">80mm thermal-paper layout supported.</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label htmlFor="footer">Receipt footer</Label>
                  <Input id="footer" value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Auto-print after checkout</p>
                    <p className="text-xs text-muted-foreground">Open print dialog automatically.</p>
                  </div>
                  <Switch checked={printAuto} onCheckedChange={setPrintAuto} />
                </div>
              </Card>

              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold">Payment methods</h2>
                    <p className="text-xs text-muted-foreground">Toggle accepted tender at checkout.</p>
                  </div>
                </div>
                <Separator />
                {[
                  { label: "Card", value: acceptCard, set: setAcceptCard },
                  { label: "POS", value: acceptPos, set: setAcceptPos },
                  { label: "Transfer", value: acceptTransfer, set: setAcceptTransfer },
                ].map((p) => (
                  <div key={p.label} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <p className="text-sm font-medium">{p.label}</p>
                    <Switch checked={p.value} onCheckedChange={p.set} />
                  </div>
                ))}
              </Card>

              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold">Notifications</h2>
                    <p className="text-xs text-muted-foreground">Choose when staff should be alerted.</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Low stock alerts</p>
                    <p className="text-xs text-muted-foreground">Notify when items hit reorder level.</p>
                  </div>
                  <Switch checked={notifyLowStock} onCheckedChange={setNotifyLowStock} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">New order alerts</p>
                    <p className="text-xs text-muted-foreground">Ping managers on every completed sale.</p>
                  </div>
                  <Switch checked={notifyOrders} onCheckedChange={setNotifyOrders} />
                </div>
              </Card>
            </div>

            
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Settings;
