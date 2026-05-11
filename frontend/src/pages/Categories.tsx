import { useState } from "react";
import { Plus, Search, Edit, Trash2, Tags } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
import { toast } from "sonner";
import { useCategories, useProducts, useOrders, useSettings, getCurrencySymbol, type Category } from "@/lib/posStore";

const COLOR_PRESETS = [
  "from-emerald-500/20 to-emerald-500/5",
  "from-amber-500/20 to-amber-500/5",
  "from-yellow-500/20 to-yellow-500/5",
  "from-sky-500/20 to-sky-500/5",
  "from-rose-500/20 to-rose-500/5",
  "from-orange-500/20 to-orange-500/5",
  "from-cyan-500/20 to-cyan-500/5",
  "from-violet-500/20 to-violet-500/5",
];

const empty: Category = {
  id: "",
  name: "",
  emoji: "🏷️",
  products: 0,
  revenue: 0,
  color: COLOR_PRESETS[0],
};

const Categories = () => {
  const [categories, setCategories] = useCategories();
  const [products, setProducts] = useProducts();
  const [orders] = useOrders();
  const [settings] = useSettings();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [draft, setDraft] = useState<Category>(empty);
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);

  const currencySymbol = getCurrencySymbol(settings?.currency_type || "USD");

  // Calculate products count and revenue for each category dynamically
  const getCategoryStats = (categoryName: string) => {
    const categoryProducts = products.filter((p) => p.category === categoryName);
    const productCount = categoryProducts.length;
    
    // Calculate actual revenue from completed orders this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const revenue = orders
      .filter(order => order.status === 'completed' && new Date(order.date) >= oneWeekAgo)
      .reduce((sum, order) => {
        const categoryOrderLines = order.lines.filter(line => {
          const product = products.find(p => p.id === line.id);
          return product?.category === categoryName;
        });
        return sum + categoryOrderLines.reduce((lineSum, line) => lineSum + (line.price * line.qty), 0);
      }, 0);
    
    return { productCount, revenue };
  };

  const filtered = categories.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  const totalProducts = categories.reduce((s, c) => s + getCategoryStats(c.name).productCount, 0);
  const totalRevenue = categories.reduce((s, c) => s + getCategoryStats(c.name).revenue, 0);

  const openNew = () => {
    setEditing(null);
    setDraft({
      ...empty,
      id: `c${Date.now()}`,
      color: COLOR_PRESETS[categories.length % COLOR_PRESETS.length],
    });
  };
  const openEdit = (c: Category) => {
    setEditing(c);
    setDraft(c);
  };
  const dialogOpen = !!draft.id;

  const save = () => {
    if (!draft.name.trim()) return toast.error("Name is required");
    setCategories((prev) =>
      editing ? prev.map((c) => (c.id === draft.id ? draft : c)) : [...prev, draft],
    );
    toast.success(editing ? "Category updated" : "Category created");
    setEditing(null);
    setDraft(empty);
  };

  const remove = (c: Category) => {
    setCategories((prev) => prev.filter((x) => x.id !== c.id));
    setProducts((prev) => prev.filter((p) => p.category !== c.name));
    toast.success(`${c.name} removed`);
    setConfirmDelete(null);
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}
          <main className="flex h-screen min-h-0 flex-col gap-4 overflow-hidden p-4 md:p-5 animate-fade-in">
            <div className="shrink-0 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-xl font-semibold text-foreground">Categories</h1>
                <p className="text-xs text-muted-foreground">
                  Organise your catalogue into shoppable departments.
                </p>
              </div>
              <Button
                size="sm"
                onClick={openNew}
                className="gap-2 rounded-full bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-95"
              >
                <Plus className="h-4 w-4" /> New category
              </Button>
            </div>

            <div className="shrink-0 grid grid-cols-1 gap-3 md:grid-cols-3">
              <Card className="border-border bg-gradient-emerald-deep p-3.5 text-primary-foreground shadow-elegant">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-foreground/10">
                    <Tags className="h-4 w-4 text-secondary" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-primary-foreground/60">
                      Total categories
                    </p>
                    <p className="mt-6 font-display text-xl font-semibold">{categories.length}</p>
                  </div>
                </div>
              </Card>
              <Card className="border-border p-3.5 shadow-card-soft">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Total products</p>
                <p className="font-display text-xl font-semibold text-foreground">{totalProducts}</p>
              </Card>
              <Card className="border-border p-3.5 shadow-card-soft">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Weekly revenue</p>
                <p className="font-display text-xl font-semibold text-success">
                  {currencySymbol}{totalRevenue.toLocaleString()}
                </p>
                {/*<p className="mt-1 text-xs text-muted-foreground">+6.4% vs last week</p>*/}
              </Card>
            </div>

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-border shadow-card-soft">
              <div className="shrink-0 flex items-center gap-3 border-b border-border p-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search categories…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-10 rounded-full border-border bg-muted/40 pl-10"
                  />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filtered.map((c) => {
                    const { productCount, revenue } = getCategoryStats(c.name);
                    return (
                    <Card
                      key={c.id}
                      className={`relative overflow-hidden border-border bg-gradient-to-br ${c.color} p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-elegant`}
                    >
                      <div className="">
                        <p className="font-display text-base font-semibold text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{productCount} products</p>
                      </div>

                      <div className="mt-0 space-y-1.5">
                        <p className="font-display text-xs font-semibold text-primary">
                          {currencySymbol}{revenue.toLocaleString()}{" "}
                          <span className="text-[11px] font-normal text-muted-foreground">this week</span>
                        </p>
                      </div>

                      <div className="mt-0 flex gap-2">
                        <Button variant="outline" size="sm" className="h-8 flex-1 gap-1.5 bg-card/70 text-xs" onClick={() => openEdit(c)}>
                          <Edit className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setConfirmDelete(c)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                    );
                  })}
                  {filtered.length === 0 && (
                    <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
                      No categories found.
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </main>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(o) => !o && setDraft(empty)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing ? "Edit category" : "New category"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div>
                <Label className="text-xs">Emoji</Label>
                <Input
                  value={draft.emoji}
                  onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
                  className="text-center text-2xl"
                />
              </div>
              <div>
                <Label className="text-xs">Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Bakery"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Products</Label>
                <div className="flex items-center justify-center h-10 rounded-md border border-input bg-muted/50">
                  <p className="font-display font-semibold text-foreground">{getCategoryStats(draft.name).productCount}</p>
                </div>
              </div>
              <div>
                <Label className="text-xs">Weekly revenue</Label>
                <div className="flex items-center justify-center h-10 rounded-md border border-input bg-muted/50">
                  <p className="font-display font-semibold text-success">{currencySymbol}{getCategoryStats(draft.name).revenue.toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs">Color theme</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDraft({ ...draft, color: c })}
                    className={`h-8 w-8 rounded-lg bg-gradient-to-br ${c} border-2 ${
                      draft.color === c ? "border-primary" : "border-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(empty)}>
              Cancel
            </Button>
            <Button
              onClick={save}
              className="bg-gradient-gold text-secondary-foreground shadow-gold hover:opacity-95"
            >
              {editing ? "Save changes" : "Create category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the category and all products in it. This action cannot be undone.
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

export default Categories;
