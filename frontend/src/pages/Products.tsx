import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Filter,
  Download,
  Edit,
  Trash2,
  Package,
  AlertTriangle,
  TrendingUp,
  Boxes,
  ScanLine,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { BarcodeScannerInput } from "@/components/pos/BarcodeScannerInput";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useProducts, useCategories, useSettings, getCurrencySymbol, type Product } from "@/lib/posStore";

const stockState = (p: Product) => {
  if (p.stock === 0) return { label: "Out", cls: "bg-destructive/15 text-destructive border-destructive/20" };
  if (p.stock <= p.reorder) return { label: "Low", cls: "bg-secondary/15 text-secondary border-secondary/30" };
  return { label: "In stock", cls: "bg-success/15 text-success border-success/20" };
};

const emptyProduct = {
  id: "",
  sku: "",
  name: "",
  price: "",
  cost: "",
  category: "Produce",
  stock: "",
  reorder: "",
  emoji: "📦",
  image: "",
};

const emptyDraft = {
  id: "",
  sku: "",
  name: "",
  price: "",
  cost: "",
  category: "Produce",
  stock: "",
  reorder: "10",
  emoji: "📦",
  image: "",
};

const PAGE_SIZE = 12;

const Products = () => {
  const [products, setProducts] = useProducts();
  const [categories] = useCategories();
  const [settings] = useSettings();
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("All");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  const catOptions = ["All", ...categories.map((c) => c.name)];

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (cat === "All" || p.category === cat) &&
          (p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.sku.toLowerCase().includes(search.toLowerCase())),
      ),
    [search, cat, products],
  );

  const stats = [
    { label: "Total Products", value: products.length, icon: Package, accent: "text-primary bg-primary/10" },
    {
      label: "Inventory value",
      value: `${currencySymbol}${products.reduce((s, p) => s + p.cost * p.stock, 0).toFixed(0)}`,
      icon: TrendingUp,
      accent: "text-success bg-success/10",
    },
    { label: "Low stock", value: products.filter((p) => p.stock <= p.reorder).length, icon: AlertTriangle, accent: "text-secondary bg-secondary/15" },
    { label: "Categories", value: categories.length, icon: Boxes, accent: "text-primary bg-primary/10" },
  ];

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const paginated = filtered.slice(pageStart, pageEnd);
  const showingStart = filtered.length === 0 ? 0 : pageStart + 1;
  const showingEnd = Math.min(pageEnd, filtered.length);

  const openNew = () => {
    setEditing(null);
    setDraft({
      ...emptyDraft,
      id: `p${Date.now()}`,
      sku: `SKU-${Math.floor(Math.random() * 9000 + 1000)}`,
      category: categories[0]?.name ?? "Produce",
    });
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setDraft({
      id: p.id,
      sku: p.sku,
      name: p.name,
      price: p.price.toString(),
      cost: p.cost.toString(),
      category: p.category,
      stock: p.stock.toString(),
      reorder: p.reorder.toString(),
      emoji: p.emoji,
      image: p.image || "",
    });
  };

  const dialogOpen = !!draft.id;

  const save = () => {
    if (!draft.name.trim()) return toast.error("Name is required");
    if (parseFloat(draft.price) <= 0) return toast.error("Price must be greater than 0");

    const productToSave: Product = {
      id: draft.id,
      sku: draft.sku,
      name: draft.name,
      price: parseFloat(draft.price) || 0,
      cost: parseFloat(draft.cost) || 0,
      category: draft.category,
      stock: parseInt(draft.stock) || 0,
      reorder: parseInt(draft.reorder) || 10,
      emoji: draft.emoji,
      image: draft.image || "",
    };

    setProducts((prev) =>
      editing ? prev.map((p) => (p.id === productToSave.id ? productToSave : p)) : [productToSave, ...prev],
    );
    toast.success(editing ? "Product updated" : "Product created");
    setEditing(null);
    setDraft(emptyDraft);
  };

  const remove = (p: Product) => {
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
    toast.success(`${p.name} removed`);
    setConfirmDelete(null);
  };

  /** Scan-to-restock: if SKU exists, +1 stock. Otherwise open new-product dialog with SKU pre-filled. */
  const handleQuickScan = (code: string) => {
    const norm = code.trim();
    const found = products.find(
      (p) => p.sku.toLowerCase() === norm.toLowerCase() || p.id === norm,
    );
    if (found) {
      setProducts((prev) =>
        prev.map((p) => (p.id === found.id ? { ...p, stock: p.stock + 1 } : p)),
      );
      toast.success(`${found.name} restocked`, {
        description: `Stock: ${found.stock} → ${found.stock + 1}`,
      });
      return;
    }
    toast.info("New barcode detected", { description: `Opening new product form for ${norm}` });
    setEditing(null);
    setDraft({
      ...emptyProduct,
      id: `p${Date.now()}`,
      sku: norm,
      category: categories[0]?.name ?? "Produce",
    });
  };

  /** Scanner inside the create/edit dialog — fills the SKU field. */
  const handleDialogScan = (code: string) => {
    setDraft((d) => ({ ...d, sku: code.trim() }));
    toast.success("Barcode captured", { description: code.trim() });
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          <main className="flex h-screen min-h-0 flex-col gap-4 overflow-hidden p-4 md:p-6 animate-fade-in">
            <div className="shrink-0 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground">Products</h1>
                <p className="text-sm text-muted-foreground">Manage your inventory, prices, and reorder thresholds.</p>
              </div>
              <Button
                onClick={openNew}
                className="gap-2 rounded-full bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-95"
              >
                <Plus className="h-4 w-4" /> New product
              </Button>
            </div>

            <div className="shrink-0 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map((s) => (
                <Card key={s.label} className="border-border p-4 shadow-card-soft">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.accent}`}>
                      <s.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
                      <p className="font-display text-lg font-semibold text-foreground">{s.value}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/*<Card className="border-border bg-gradient-to-br from-primary/5 via-card to-secondary/5 p-4 shadow-card-soft">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ScanLine className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold text-foreground">
                      Quick scan to restock
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Scan an item — known SKUs get +1 stock; unknown codes open a new product.
                    </p>
                  </div>
                </div>
                <div className="md:w-[360px]">
                  <BarcodeScannerInput onScan={handleQuickScan} autoFocus={false} />
                </div>
              </div>
            </Card>*/}

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-border py-1 shadow-card-soft">
              <div className="shrink-0 flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search products or SKU…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="h-10 rounded-full border-border bg-muted/40 pl-10"
                  />
                </div>
                <Button variant="outline" size="sm" className="h-9 gap-2 rounded-full">
                  <Filter className="h-3.5 w-3.5" /> Filter
                </Button>
                <Button variant="outline" size="sm" className="h-9 gap-2 rounded-full">
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>

              {/*<div className="shrink-0 border-b border-border px-4 py-1">
                <div className="w-full max-w-full overflow-x-scroll whitespace-nowrap pb-1 [scrollbar-gutter:stable]">
                  <div className="flex w-max gap-2">
                    {catOptions.map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setCat(c);
                          setPage(1);
                        }}
                        className={`flex-none rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                          cat === c
                            ? "bg-primary text-primary-foreground shadow-elegant"
                            : "bg-muted text-muted-foreground hover:bg-muted/70"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>*/}

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-1 gap-3 p-4 pt-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {paginated.map((p) => {
                    const st = stockState(p);
                    return (
                      <Card
                        key={p.id}
                        className="group flex flex-col gap-2 border-border p-3 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elegant"
                      >
                        <div className="overflow-hidden rounded-2xl bg-muted/10">
                          <img
                            src={p.image && p.image.trim() ? p.image : new URL("/src/assets/placeholder.jpg", import.meta.url).href}
                            alt={p.name}
                            className="h-20 w-full object-contain object-center"
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-display text-xs font-semibold text-foreground line-clamp-2">{p.name}</p>
                              <p className="text-[9px] text-muted-foreground">{p.sku}</p>
                            </div>
                            <Badge variant="outline" className={st.cls}>
                              {st.label}
                            </Badge>
                          </div>
                          <p className="text-[9px] text-muted-foreground">{p.category}</p>
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-display text-base font-semibold text-primary">{currencySymbol}{p.price.toFixed(2)}</p>
                            <span className="inline-flex rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">Stock {p.stock}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-3">
                          <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={() => openEdit(p)}>
                            <Edit className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => setConfirmDelete(p)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                  {filtered.length === 0 && (
                    <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
                      No products found.
                    </div>
                  )}
                </div>
              </div>
              <div className="shrink-0 flex flex-col gap-3 border-t border-border p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {showingStart}-{showingEnd} of {filtered.length} products
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <span className="min-w-16 text-center">
                    Page {currentPage} of {pageCount}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                    disabled={currentPage === pageCount}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          </main>
        </div>
      </div>

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && setDraft(emptyDraft)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing ? "Edit product" : "New product"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <div className="hidden">
                <Label className="text-xs">Emoji</Label>
                <Input
                  value={draft.emoji}
                  onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
                  className="text-center text-2xl"
                />
              </div>
              <div className="col-span-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3 -mt-2 mb-2">
                <div className="flex items-center gap-3 rounded-xl p-1">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <ScanLine className="h-5 w-5" />
                    <span className="absolute inset-0 rounded-full border border-primary/30 animate-ping" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Scanning product</p>
                    <p className="text-xs text-muted-foreground">Waiting for barcode input...</p>
                  </div>
                </div>
                <BarcodeScannerInput onScan={handleDialogScan} placeholder="Scan or type the barcode…" />
              </div>
              <div>
                <Label className="text-xs">Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Hass Avocado"
                />
              </div>
            </div>
            <div className="col-span-2">
              <Label className="text-xs">Product Image</Label>
              <div className="flex flex-col gap-2">
                {draft.image && draft.image.trim() && (
                  <div className="flex h-24 w-full items-center justify-center rounded-lg border border-border bg-muted/30 overflow-hidden">
                    <img 
                      src={draft.image} 
                      alt="Product preview" 
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const result = event.target?.result as string;
                        setDraft({ ...draft, image: result });
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="cursor-pointer"
                />
                {draft.image && draft.image.trim() && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDraft({ ...draft, image: "" })}
                  >
                    Remove Image
                  </Button>
                )}
              </div>
            </div>
            <div className="col-span-2">
              <Label className="text-xs">SKU</Label>
              <Input
                value={draft.sku}
                onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Select
                value={draft.category}
                onValueChange={(v) => setDraft({ ...draft, category: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      {c.emoji} {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Price</Label>
              <Input
                type="number"
                step="0.01"
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs">Cost</Label>
              <Input
                type="number"
                step="0.01"
                value={draft.cost}
                onChange={(e) => setDraft({ ...draft, cost: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs">Stock</Label>
              <Input
                type="number"
                value={draft.stock}
                onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs">Reorder point</Label>
              <Input
                type="number"
                value={draft.reorder}
                onChange={(e) => setDraft({ ...draft, reorder: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(emptyDraft)}>
              Cancel
            </Button>
            <Button
              onClick={save}
              className="bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-95"
            >
              {editing ? "Save changes" : "Create product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This product will be removed from your catalog and the POS terminal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && remove(confirmDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
};

export default Products;
