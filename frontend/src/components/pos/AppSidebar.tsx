import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Receipt,
  BarChart3,
  Tags,
  Truck,
  Settings,
  HelpCircle,
  Store,
  LogOut,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { authStore, useAuth, type Role } from "@/lib/auth";
import { useSettings } from "@/lib/posStore";


type NavItem = {
  title: string;
  url: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
};

const mainItems: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard, roles: ["admin"] },
  { title: "Point of Sale", url: "/pos", icon: ShoppingCart, roles: ["admin", "sales"] },
  { title: "Orders", url: "/orders", icon: Receipt, roles: ["admin", "sales"] },
  { title: "Products", url: "/products", icon: Package, roles: ["admin"] },
  { title: "Categories", url: "/categories", icon: Tags, roles: ["admin"] },
];

const manageItems: NavItem[] = [
  { title: "Customers", url: "/customers", icon: Users, roles: ["admin"] },
  //{ title: "Suppliers", url: "/suppliers", icon: Truck, roles: ["admin"] },
  { title: "Users", url: "/users", icon: UserCog, roles: ["admin"] },
  //{ title: "Reports", url: "/reports", icon: BarChart3, roles: ["admin"] },
];

const systemItems: NavItem[] = [
  { title: "Settings", url: "/settings", icon: Settings, roles: ["admin"] },
  { title: "Help Center", url: "/help", icon: HelpCircle, roles: ["admin", "sales"] },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const user = useAuth();
  const navigate = useNavigate();
  const [settings] = useSettings();
  const role: Role = user?.role ?? "sales";

  const filterByRole = (items: NavItem[]) => items.filter((i) => i.roles.includes(role));
  const main = filterByRole(mainItems);
  const manage = filterByRole(manageItems);
  const system = filterByRole(systemItems);

  const handleSignOut = () => {
    authStore.signOut();
    navigate("/login", { replace: true });
  };

  const storeName = settings?.store_name || "Store";

  const renderItem = (item: NavItem) => (
    <SidebarMenuItem key={item.title}>
      <SidebarMenuButton
        asChild
        className="data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-primary-foreground"
      >
        <NavLink
          to={item.url}
          end
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
          activeClassName="!bg-sidebar-primary !text-sidebar-primary-foreground font-medium shadow-gold"
        >
          <item.icon className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span className="text-sm">{item.title}</span>}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border/60 bg-sidebar">
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-gold shadow-gold">
            <Store className="h-5 w-5 text-sidebar-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm font-semibold text-sidebar-foreground">
                {storeName}
              </span>
              <span className="text-[11px] text-sidebar-foreground/60">Supermarket Suite</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-sidebar px-2 py-4">
        {main.length > 0 && (
          <SidebarGroup>
            {!collapsed && (
              <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/50">
                Main
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">{main.map(renderItem)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {manage.length > 0 && (
          <SidebarGroup className="mt-4">
            {!collapsed && (
              <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/50">
                Manage
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">{manage.map(renderItem)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {system.length > 0 && (
          <SidebarGroup className="mt-4">
            {!collapsed && (
              <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/50">
                System
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">{system.map(renderItem)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/60 bg-sidebar p-3 space-y-2">
        {user && !collapsed && (
          <div className="rounded-lg bg-sidebar-accent/60 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              <p className="text-[11px] font-semibold text-sidebar-foreground">{user.name}</p>
            </div>
            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-sidebar-foreground/60">
              {user.role === "admin" ? "Administrator" : "Sales associate"}
            </p>
          </div>
        )}
        {!collapsed ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start gap-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSignOut}
            className="mx-auto text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
