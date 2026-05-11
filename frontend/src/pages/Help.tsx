import { useState } from "react";
import { Search, BookOpen, MessageCircle, Video, Mail, Phone, ShoppingCart, Package, Printer, Barcode, ShieldCheck } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const TOPICS = [
  { icon: ShoppingCart, title: "Point of Sale", desc: "Ring up sales, apply discounts, take payments." },
  { icon: Package, title: "Inventory", desc: "Add products, manage stock and reorder levels." },
  { icon: Printer, title: "Receipts & printing", desc: "Configure 80mm thermal printers and footers." },
  { icon: Barcode, title: "Barcode scanning", desc: "Use USB / Bluetooth scanners for fast checkout." },
  { icon: ShieldCheck, title: "Roles & permissions", desc: "Admin vs Sales access — who sees what." },
  { icon: BookOpen, title: "Reports", desc: "Read dashboards, export data, track trends." },
];

const FAQ = [
  {
    q: "How do I print a receipt after checkout?",
    a: "After tapping Checkout in the POS, a receipt preview opens. Click 'Print receipt' — the layout is optimised for 80mm thermal paper. You can also enable auto-print in Settings.",
  },
  {
    q: "How does barcode scanning work?",
    a: "PointSuite supports any USB or Bluetooth scanner that emulates a keyboard. Just focus the scan input on the Products page or the new-product dialog and scan — the SKU is captured instantly.",
  },
  {
    q: "What is the difference between Admin and Sales roles?",
    a: "Admin users can access every page including Products, Categories, Reports and Settings. Sales users are limited to Point of Sale and Orders for daily operations.",
  },
  {
    q: "How do I add a new product quickly?",
    a: "On the Products page, scan an unknown barcode — a new product dialog opens with the SKU pre-filled. Fill in the price, category and stock then save.",
  },
  {
    q: "Where are my orders stored?",
    a: "Orders are stored locally in the browser via the PointSuite data store. You can review them on the Orders page and re-open any receipt for re-printing.",
  },
  {
    q: "Can I change the tax rate or currency?",
    a: "Yes — go to Settings → Store profile to update currency code and the default tax rate. Changes apply to new transactions immediately.",
  },
];

const Help = () => {
  const [search, setSearch] = useState("");
  const filteredFaq = FAQ.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}
          <main className="h-screen min-h-0 space-y-6 overflow-y-auto p-4 md:p-6 animate-fade-in">
            <Card className="relative overflow-hidden border-secondary/20 bg-gradient-to-br from-primary/10 via-background to-secondary/5 p-8">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-secondary">Help center</p>
                <h1 className="font-display text-3xl font-semibold text-foreground">
                  How can we help you today?
                </h1>
                <p className="text-sm text-muted-foreground">
                  Browse guides, watch quick tutorials or chat with our support team.
                </p>
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search articles, FAQs, shortcuts…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-12 rounded-full border-border bg-background pl-10 text-sm shadow-sm"
                  />
                </div>
              </div>
            </Card>

            <div>
              <h2 className="mb-3 font-display text-lg font-semibold text-foreground">Browse topics</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {TOPICS.map((t) => (
                  <Card
                    key={t.title}
                    className="group cursor-pointer p-5 transition-all hover:border-secondary/40 hover:shadow-gold"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-secondary/15 group-hover:text-secondary">
                        <t.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{t.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{t.desc}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2 p-6">
                <h2 className="mb-4 font-display text-lg font-semibold text-foreground">
                  Frequently asked questions
                </h2>
                {filteredFaq.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No articles match your search.</p>
                ) : (
                  <Accordion type="single" collapsible className="w-full">
                    {filteredFaq.map((f, i) => (
                      <AccordionItem key={i} value={`item-${i}`}>
                        <AccordionTrigger className="text-left text-sm font-medium">
                          {f.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-sm text-muted-foreground">
                          {f.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                )}
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-foreground">Get in touch</h2>
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <MessageCircle className="mt-0.5 h-5 w-5 text-secondary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Live chat</p>
                      <p className="text-xs text-muted-foreground">Avg. response under 2 min</p>
                    </div>
                    <Button size="sm" variant="outline">Open</Button>
                  </div>
                  <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <Mail className="mt-0.5 h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Email support</p>
                      <p className="text-xs text-muted-foreground">support@PointSuite.app</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <Phone className="mt-0.5 h-5 w-5 text-success" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Phone</p>
                      <p className="text-xs text-muted-foreground">+1 (800) 555-FLARE</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <Video className="mt-0.5 h-5 w-5 text-secondary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Video tutorials</p>
                      <p className="text-xs text-muted-foreground">12 walkthroughs available</p>
                    </div>
                    <Button size="sm" variant="outline">Watch</Button>
                  </div>
                </div>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Help;
