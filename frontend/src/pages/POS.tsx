import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ScanLine,
  Pause,
  Percent,
  CreditCard,
  Banknote,
  Wallet,
  Receipt,
  User,
  X,
  Printer,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
// @ts-ignore
import Barcode from "react-barcode";
import JsBarcode from 'jsbarcode';
import { BarcodeScannerInput } from "@/components/pos/BarcodeScannerInput";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { addOrder, useProducts, useSettings, getCurrencySymbol, useCustomers, type Product as StoreProduct, type Customer } from "@/lib/posStore";
import { useAuth } from "@/lib/auth";

type CartItem = StoreProduct & { qty: number };

const TAX_RATE = 0;

const POS = () => {
  const [products, setProducts] = useProducts();
  const [settings] = useSettings();
  const [customers, setCustomers] = useCustomers();
  const user = useAuth();
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category)))],
    [products],
  );

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lastScanned, setLastScanned] = useState<{
    code: string;
    product?: StoreProduct;
    found: boolean;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "POS" | "Transfer">("Cash");
  const [lastReceipt, setLastReceipt] = useState<{
    id: string;
    items: CartItem[];
    subtotal: number;
    discountAmt: number;
    tax: number;
    total: number;
    method: string;
    date: string;
    customer?: string;
    cashier?: string;
  } | null>(null);

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");
  const storeName = settings?.store_name || "Store";
  const storeAddress = settings?.store_address || "Address not set";
  const phone = settings?.phone || "Phone not set";
  const email = settings?.email || "Email not set";
  const receiptFooter = settings?.receipt_footer || "Thank you for choosing us!";



  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (activeCategory === "All" || p.category === activeCategory) &&
          p.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [activeCategory, search, products],
  );

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountAmt = subtotal * (discount / 100);
  const taxable = subtotal - discountAmt;
  const tax = taxable * TAX_RATE;
  const total = taxable + tax;
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);

  const addToCart = (p: StoreProduct) => {
    if (p.stock <= 0) {
      toast.error(`${p.name} is out of stock`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.id === p.id);
      if (existing && existing.qty >= p.stock) {
        toast.error("Not enough stock", {
          description: `${p.name} has ${p.stock} available.`,
        });
        return prev;
      }
      if (existing) return prev.map((c) => (c.id === p.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { ...p, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) =>
    setCart((prev) => {
      const item = prev.find((c) => c.id === id);
      if (!item) return prev;

      const nextQty = item.qty + delta;
      if (nextQty > item.stock) {
        toast.error("Not enough stock", {
          description: `${item.name} has ${item.stock} available.`,
        });
        return prev;
      }

      return prev.map((c) => (c.id === id ? { ...c, qty: nextQty } : c)).filter((c) => c.qty > 0);
    });

  const removeItem = (id: string) => setCart((prev) => prev.filter((c) => c.id !== id));

  const handleProductScan = (code: string) => {
    const norm = code.trim();
    const found = products.find(
      (p) => p.sku.toLowerCase() === norm.toLowerCase() || p.id.toLowerCase() === norm.toLowerCase(),
    );

    if (!found) {
      setLastScanned({ code: norm, found: false });
      return;
    }

    addToCart(found);
    setLastScanned({ code: norm, product: found, found: true });
  };

  const handleAddCustomer = () => {
    if (!newCustomerName.trim()) {
      toast.error("Please enter a customer name");
      return;
    }

    const newCustomer: Customer = {
      id: `CUST-${Date.now()}`,
      name: newCustomerName.trim(),
      email: "",
      phone: "",
      tier: "New",
      visits: 0,
      spent: 0,
    };

    setSelectedCustomer(newCustomer);
    setNewCustomerName("");
    setIsEditingCustomer(false);
    toast.success(`Customer "${newCustomer.name}" selected`);
  };

  const openCheckout = (method: "Cash" | "POS" | "Transfer") => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }
    setPaymentMethod(method);
    setCheckoutOpen(true);
  };

  const confirmCheckout = async () => {
    const unavailable = cart.find((item) => item.qty > item.stock);
    if (unavailable) {
      toast.error("Not enough stock", {
        description: `${unavailable.name} has ${unavailable.stock} available.`,
      });
      return;
    }

    const id = `INV-${Math.floor(Math.random() * 9000 + 1000)}`;
    const order = {
      id,
      customer: selectedCustomer?.name || "Walk-in",
      items: itemCount,
      lines: cart.map((c) => ({ id: c.id, name: c.name, price: c.price, qty: c.qty, emoji: c.emoji })),
      subtotal,
      discount: discountAmt,
      tax,
      total,
      payment: paymentMethod,
      status: "completed" as const,
      cashier: user?.name || "Unknown",
      date: new Date().toISOString(),
    };
    const receipt = {
      id,
      items: cart,
      subtotal,
      discountAmt,
      tax,
      total,
      method: paymentMethod,
      date: new Date().toLocaleString(),
      customer: selectedCustomer?.name || "Walk-in",
      cashier: user?.name || "Unknown",
    };

    try {
      await addOrder(order);
      if (selectedCustomer) {
        setCustomers(prev => prev.map(c => c.id === selectedCustomer.id ? { ...c, visits: c.visits + 1, spent: c.spent + total } : c));
      }
      setProducts((prev) =>
        prev.map((product) => {
          const sold = cart.find((item) => item.id === product.id);
          if (!sold) return product;

          return { ...product, stock: Math.max(0, product.stock - sold.qty) };
        }),
      );
      setLastReceipt(receipt);
      toast.success(`Payment of ${currencySymbol}${total.toFixed(2)} via ${paymentMethod} accepted`, {
        description: `Receipt #${id}`,
      });
    } catch {
      toast.error("Could not complete order", {
        description: "Inventory was not changed.",
      });
    }
  };

  const cartSidebar = (
    <div className="flex min-h-0 flex-col w-full overflow-hidden rounded-2xl bg-gradient-emerald-deep shadow-elegant">
      <div className="shrink-0 border-b border-primary-foreground/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground">
              <User className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-primary-foreground/60">
                Customer
              </p>
              <p className="text-sm font-medium text-primary-foreground">
                {selectedCustomer?.name || "Walk-in"}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSelectedCustomer(null);
              setIsEditingCustomer(true);
              setNewCustomerName("");
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 transition-colors"
          >
            Change
          </button>
        </div>
        {isEditingCustomer && (
          <div className="flex gap-2">
            <Input
              placeholder="Enter customer name…"
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAddCustomer()}
              autoFocus
              className="h-9 flex-1 rounded-lg border-primary-foreground/15 bg-primary-foreground/5 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:bg-primary-foreground/10"
            />
            <Button
              onClick={handleAddCustomer}
              disabled={!newCustomerName.trim()}
              className="h-9 px-3 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 disabled:opacity-50"
            >
              Add
            </Button>
          </div>
        )}
      </div>

      <div className="shrink-0 flex items-center justify-between px-3 pt-3">
        <div>
          <p className="font-display text-xs font-semibold text-primary-foreground">
            Current Order
          </p>
          <span className="text-xs text-primary-foreground/60">{itemCount} items</span>
        </div>
        <div>
          <Button
            variant="ghost"
            onClick={() => {
              setCart([]);
              setDiscount(0);
            }}
            className="h-8 gap-1 rounded-lg px-2 text-xs text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-destructive"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </Button>
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-foreground/10">
              <Receipt className="h-6 w-6 text-primary-foreground/60" />
            </div>
            <p className="mt-3 text-sm text-primary-foreground/70">Cart is empty</p>
            <p className="text-xs text-primary-foreground/40">
              Tap a product to add it to the order
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 h-[36vh]">
            {cart.map((item) => (
              <Card key={item.id} className="border-0 bg-primary-foreground/5 p-2 backdrop-blur-sm">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <p className="truncate text-xs font-medium text-primary-foreground">
                        {item.name}
                      </p>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-primary-foreground/40 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <div className="flex items-center gap-0.5 rounded-full bg-primary-foreground/10 p-0.5">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-primary-foreground hover:bg-primary-foreground/15"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </button>
                        <span className="w-5 text-center text-[11px] font-semibold text-primary-foreground">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-primary-foreground hover:bg-primary-foreground/15"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>
                      <span className="font-display text-xs font-semibold text-secondary">
                        {currencySymbol}{(item.price * item.qty).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="shrink-0 border-t border-primary-foreground/10 bg-primary-foreground/[0.03] p-3">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-primary-foreground/70">
            <span>Subtotal</span>
            <span>{currencySymbol}{subtotal.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between text-primary-foreground/70">
            <button
              onClick={() => setDiscount((d) => (d === 0 ? 10 : 0))}
              className="flex items-center gap-1 hover:text-secondary"
            >
              <Percent className="h-3 w-3" />
              Discount {discount > 0 && `(${discount}%)`}
            </button>
            <span>−{currencySymbol}{discountAmt.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-primary-foreground/70">
            <span>Tax (0.0%)</span>
            <span>{currencySymbol}{tax.toFixed(2)}</span>
          </div>
          <Separator className="my-1.5 bg-primary-foreground/10" />
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] uppercase tracking-widest text-primary-foreground/60">
              Total
            </span>
            <span className="font-display text-xl font-semibold text-primary-foreground">
              {currencySymbol}{total.toFixed(2)}
            </span>
          </div>
        </div>

        <div className={`mt-2 grid gap-1.5 ${
          [settings?.accept_pos, settings?.accept_card, settings?.accept_transfer].filter(Boolean).length === 1
            ? "grid-cols-1"
            : [settings?.accept_pos, settings?.accept_card, settings?.accept_transfer].filter(Boolean).length === 2
              ? "grid-cols-2"
              : "grid-cols-3"
        }`}>
          <Button
            variant="outline"
            onClick={() => setPaymentMethod("Cash")}
            className={`h-9 gap-1.5 rounded-lg border-primary-foreground/15 bg-primary-foreground/5 px-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground ${
              paymentMethod === "Cash" ? "ring-2 ring-secondary" : ""
            }`}
          >
            <Banknote className="h-3.5 w-3.5" />
            <span className="text-[10px]">Cash</span>
          </Button>
          {settings?.accept_card === 1 && (
            <Button
              variant="outline"
              onClick={() => setPaymentMethod("POS")}
              className={`h-9 gap-1.5 rounded-lg border-primary-foreground/15 bg-primary-foreground/5 px-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground ${
                paymentMethod === "POS" ? "ring-2 ring-secondary" : ""
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span className="text-[10px]">POS</span>
            </Button>
          )}
          {settings?.accept_transfer === 1 && (
            <Button
              variant="outline"
              onClick={() => setPaymentMethod("Transfer")}
              className={`h-9 gap-1.5 rounded-lg border-primary-foreground/15 bg-primary-foreground/5 px-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground ${
                paymentMethod === "Transfer" ? "ring-2 ring-secondary" : ""
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              <span className="text-[10px]">Transfer</span>
            </Button>
          )}
        </div>

        <Button
          onClick={() => openCheckout(paymentMethod)}
          className="mt-2 h-10 w-full rounded-lg bg-gradient-gold font-semibold text-secondary-foreground shadow-gold hover:opacity-95"
        >
          <Receipt className="h-3.5 w-3.5" />
          Checkout · {currencySymbol}{total.toFixed(2)}
        </Button>
      </div>
    </div>
  );

  



  const printReceipt = async () => {
      try {
        if (!window.posApi?.print?.receipt) {
          toast.error("Printing is not available on this device.");
          return;
        }
  
        const receiptData = {
          id: lastReceipt.id,
          items: lastReceipt.items.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            qty: item.qty,
          })),
          storeName: settings?.store_name,
          storeAddress: settings?.store_address,
          phone: settings?.phone,
          email: settings?.email,
          receiptFooter: settings?.receipt_footer,
          subtotal: lastReceipt.subtotal,
          discount: lastReceipt.discountAmt,
          tax: lastReceipt.tax,
          total: lastReceipt.total,
          method: lastReceipt.method,
          date: lastReceipt.date,
          currencySymbol: currencySymbol,
          customer: lastReceipt.customer,
          cashier: lastReceipt.cashier,
        };
          
  
        await window.posApi.print.receipt(receiptData);
        toast.success("Receipt printed successfully!");
      } catch (error) {
        console.error("Error printing receipt:", error);
        toast.error("Failed to print receipt. Please try again.");
      }
    };

  const closeAndReset = () => {
    setCheckoutOpen(false);
    setLastReceipt(null);
    setCart([]);
    setDiscount(0);
    setSelectedCustomer(null);
    setNewCustomerName("");
    setIsEditingCustomer(false);
  };

  // Receipt body — reused by preview + checkout dialogs.
  const ReceiptBody = ({
    data,
    forPrint = false,
  }: {
    data: {
      id?: string;
      items: CartItem[];
      subtotal: number;
      discountAmt: number;
      tax: number;
      total: number;
      method: string;
      date: string;
      customer?: string;
      cashier?: string;
    };
    forPrint?: boolean;
  }) => (
    <div
      id={forPrint ? "print-receipt" : undefined}
      className="bg-card p-6 font-mono text-sm text-foreground max-h-[70vh] overflow-y-auto"
    >
      <div className="text-center">
        <p className="font-display text-lg font-semibold">{storeName}</p>
        <p className="text-[11px] text-muted-foreground">{storeAddress}</p>
        <p className="text-[11px] text-muted-foreground">{phone} | {email}</p>
        <p className="text-[11px] text-muted-foreground">{data.date}</p>
        
      </div>
      <div className="my-3 border-t border-dashed border-border" />
      <div className="space-y-1 text-[11px]">
        {data.id && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Receipt:</span>
            <span className="font-medium">#{data.id}</span>
          </div>
        )}
        {data.customer && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Customer:</span>
            <span className="font-medium">{data.customer}</span>
          </div>
        )}
        {data.cashier && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Cashier:</span>
            <span className="font-medium">{data.cashier}</span>
          </div>
        )}
      </div>
      <div className="my-3 border-t border-dashed border-border" />
      <table className="w-full text-[11px]">
        <thead>
          <tr className="border-b border-dashed border-border">
            <th className="text-left font-medium">Product</th>
            <th className="text-center font-medium">Qty</th>
            <th className="text-right font-medium">Price</th>
            <th className="text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((i) => (
            <tr key={i.id}>
              <td className="truncate pr-2">{i.name}</td>
              <td className="text-center">{i.qty}</td>
              <td className="text-right">{currencySymbol}{i.price.toFixed(2)}</td>
              <td className="text-right">{currencySymbol}{(i.price * i.qty).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="my-3 border-t border-dashed border-border" />
      <div className="space-y-1">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{currencySymbol}{data.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Discount</span>
          <span>−{currencySymbol}{data.discountAmt.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Tax (0.0%)</span>
          <span>{currencySymbol}{data.tax.toFixed(2)}</span>
        </div>
        <div className="mt-2 flex justify-between border-t border-border pt-2 font-display text-base font-semibold">
          <span>Total</span>
          <span>{currencySymbol}{data.total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Paid via</span>
          <span>{data.method}</span>
        </div>
      </div>
      <div className="my-3 border-t border-dashed border-border" />
      <p className="text-center text-[11px] text-muted-foreground">
        {receiptFooter}
      </p>
      {data.id && (
        <div className="mt-3 flex flex-col items-center justify-center">
          {/* @ts-ignore */}
          <Barcode
            value={data.id}
            format="CODE128"
            width={2}
            height={40}
            displayValue={false}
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
      )}
    </div>
  );

  const previewData = {
    items: cart,
    subtotal,
    discountAmt,
    tax,
    total,
    method: paymentMethod,
    date: new Date().toLocaleString(),
    customer: selectedCustomer?.name || "Walk-in",
    cashier: user?.name || "Unknown",
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background no-print">
        <AppSidebar />

        <div className="flex min-h-0 flex-1 flex-col w-[10%]">
          {/*<TopBar />*/}
          <div className="px-6 pt-4 pb-0">
            <h1 className="font-display text-xl font-semibold text-foreground">Point of Sale</h1>
            <p className="text-xs text-muted-foreground">
              Search, scan, and add products to build the customer&apos;s order.
            </p>
          </div>
          <main className="mb-4 flex h-[calc(100vh-3rem)] min-h-0 flex-col gap-4 overflow-hidden p-4 py-1 md:mb-6 md:h-[calc(100vh-3rem)] md:p-6 lg:flex-row animate-fade-in">
            <section className="flex min-h-0 flex-1 flex-col w-full lg:w-[70%] overflow-hidden rounded-2xl border border-border bg-card shadow-card-soft">
              <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search or scan barcode…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-11 rounded-full border-border bg-muted/40 pl-10"
                  />
                </div>
                <Button
                  variant="outline"
                  className="h-11 gap-2 rounded-full border-border"
                  onClick={() => {
                    setLastScanned(null);
                    setScannerOpen(true);
                  }}
                >
                  <ScanLine className="h-4 w-4" />
                  Scan item
                </Button>
              </div>

              <div className="border-b border-border px-4 py-3">
                <div className="w-full max-w-full overflow-x-scroll whitespace-nowrap pb-1 [scrollbar-gutter:stable]">
                  <div className="flex w-max gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`flex-none rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                          activeCategory === cat
                            ? "bg-primary text-primary-foreground shadow-elegant"
                            : "bg-muted text-muted-foreground hover:bg-muted/70"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
                  {filtered.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      className="group flex flex-col items-start gap-2 rounded-xl border border-border bg-background p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elegant"
                    >
                      <div className="flex h-20 w-full items-center justify-center rounded-lg bg-muted/60 overflow-hidden">
                        <img
                          src={p.image && p.image.trim() ? p.image : new URL("/src/assets/placeholder.jpg", import.meta.url).href}
                          alt={p.name}
                          className="h-20 w-full object-contain object-center"
                        />
                      </div>
                      <div className="w-full">
                        <p className="line-clamp-1 text-sm font-medium text-foreground">{p.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.stock} · {p.category}
                        </p>
                      </div>
                      <div className="flex w-full items-center justify-between">
                        <span className="font-display text-sm font-semibold text-primary">
                          {currencySymbol}{p.price.toFixed(2)}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary/15 text-secondary opacity-0 transition-opacity group-hover:opacity-100">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                  {filtered.length === 0 && (
                    <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
                      No products match your search.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </section>

            <aside className="hidden lg:flex min-h-0 flex-col w-full lg:w-[30%]">
              {cartSidebar}
            </aside>
          </main>

          <Button
            variant="secondary"
            onClick={() => setCartOpen(true)}
            className="fixed bottom-4 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elegant hover:bg-primary/90 lg:hidden"
          >
            <Receipt className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
                {itemCount}
              </span>
            )}
          </Button>

          <Dialog open={cartOpen} onOpenChange={setCartOpen}>
            <DialogContent className="max-w-md overflow-hidden p-0">
              {cartSidebar}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Product scanner modal */}
      <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent className="max-w-md overflow-hidden p-0">
          <DialogHeader className="bg-gradient-emerald-deep p-5 text-primary-foreground">
            <DialogTitle className="flex items-center gap-2 font-display">
              <ScanLine className="h-5 w-5 text-secondary" />
              Product scanner
            </DialogTitle>
            <p className="text-xs text-primary-foreground/70">
              Scanner is active. Scan a barcode or enter a SKU.
            </p>
          </DialogHeader>

          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 p-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ScanLine className="h-5 w-5" />
                <span className="absolute inset-0 rounded-full border border-primary/30 animate-ping" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Scanning product</p>
                <p className="text-xs text-muted-foreground">Waiting for barcode input...</p>
              </div>
            </div>

            <BarcodeScannerInput
              onScan={handleProductScan}
              placeholder="Scan or type product SKU..."
              autoFocus={scannerOpen}
            />

            {lastScanned && (
              <div
                className={`rounded-xl border p-3 text-sm ${
                  lastScanned.found
                    ? "border-secondary/30 bg-secondary/10 text-foreground"
                    : "border-destructive/30 bg-destructive/10 text-foreground"
                }`}
              >
                {lastScanned.found && lastScanned.product ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">Added to cart</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {lastScanned.product.name} · {lastScanned.product.sku}
                      </p>
                    </div>
                    <span className="text-lg">{lastScanned.product.emoji}</span>
                  </div>
                ) : (
                  <div>
                    <p className="font-medium">Product not found</p>
                    <p className="text-xs text-muted-foreground">No product matched {lastScanned.code}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border bg-muted/30 p-4">
            <Button variant="outline" onClick={() => setScannerOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt preview modal (before payment) */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="bg-gradient-emerald-deep p-5 text-primary-foreground">
            <DialogTitle className="flex items-center gap-2 font-display">
              <Eye className="h-5 w-5 text-secondary" />
              Receipt preview
            </DialogTitle>
            <p className="text-xs text-primary-foreground/70">
              Review the order before charging the customer
            </p>
          </DialogHeader>
          <ReceiptBody data={previewData} />
          <DialogFooter className="gap-2 border-t border-border bg-muted/30 p-4 sm:gap-2">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setPreviewOpen(false);
                openCheckout(paymentMethod);
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Receipt className="h-4 w-4" />
              Proceed to checkout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Checkout / paid receipt dialog */}
      <Dialog open={checkoutOpen} onOpenChange={(o) => {
        if (o) {
          setCheckoutOpen(o);
        } else {
          if (lastReceipt) {
            closeAndReset();
          } else {
            setCheckoutOpen(false);
          }
        }
      }}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="bg-gradient-emerald-deep p-5 text-primary-foreground no-print">
            <DialogTitle className="flex items-center gap-2 font-display">
              {lastReceipt ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-secondary" />
                  Payment confirmed
                </>
              ) : (
                <>
                  <Receipt className="h-5 w-5 text-secondary" />
                  Confirm checkout
                </>
              )}
            </DialogTitle>
            <p className="text-xs text-primary-foreground/70">
              {lastReceipt
                ? "Print receipt or close to start a new order"
                : `Charging ${currencySymbol}${total.toFixed(2)} via ${paymentMethod}`}
            </p>
          </DialogHeader>

          <ReceiptBody
            forPrint={!!lastReceipt}
            data={
              lastReceipt
                ? {
                    id: lastReceipt.id,
                    items: lastReceipt.items,
                    subtotal: lastReceipt.subtotal,
                    discountAmt: lastReceipt.discountAmt,
                    tax: lastReceipt.tax,
                    total: lastReceipt.total,
                    method: lastReceipt.method,
                    date: lastReceipt.date,
                    customer: lastReceipt.customer,
                    cashier: lastReceipt.cashier,
                  }
                : previewData
            }
          />

          <DialogFooter className="gap-2 border-t border-border bg-muted/30 p-4 no-print sm:gap-2">
            {!lastReceipt ? (
              <>
                <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={confirmCheckout}
                  className="bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm order
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={closeAndReset}>
                  New order
                </Button>
                <Button
                  onClick={printReceipt}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Printer className="h-4 w-4" />
                  Print receipt
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};

export default POS;
