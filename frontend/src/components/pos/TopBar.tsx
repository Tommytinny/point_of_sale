import { Bell, Search, ChevronDown, Calendar } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLocation } from "react-router-dom";

const pageTitles: Record<string, string> = {
  "/": "Sales Dashboard",
  "/pos": "Point of Sale",
  "/orders": "Orders",
  "/products": "Products",
  "/categories": "Categories",
};

export function TopBar() {
  const { pathname } = useLocation();
  const pageTitle = pageTitles[pathname] ?? "Dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
      <SidebarTrigger className="text-foreground" />
      <div className="hidden md:flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Overview</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="font-medium text-foreground">{pageTitle}</span>
      </div>

      <div className="ml-auto flex items-center gap-2 md:gap-3">
        {/*<div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products, orders, customers…"
            className="h-10 w-72 rounded-full border-border bg-muted/50 pl-9 text-sm focus-visible:ring-primary"
          />
        </div>

        <Button variant="outline" size="sm" className="hidden lg:flex h-10 gap-2 rounded-full border-border">
          <Calendar className="h-4 w-4" />
          <span>Today</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>*

        <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full">
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-secondary ring-2 ring-background" />
        </Button>

        <div className="flex items-center gap-3 rounded-full border border-border bg-card pl-1 pr-3 py-1">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs font-semibold">
              AM
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-xs font-semibold text-foreground">Amara Mensah</span>
            <span className="text-[10px] text-muted-foreground">Store Manager</span>
          </div>
        </div>**/}
      </div>
    </header>
  );
}
