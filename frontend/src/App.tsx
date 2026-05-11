import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RequireRole } from "@/components/auth/RequireRole";
import Index from "./pages/Index.tsx";
import POS from "./pages/POS.tsx";
import Orders from "./pages/Orders.tsx";
import Products from "./pages/Products.tsx";
import Categories from "./pages/Categories.tsx";
import Login from "./pages/Login.tsx";
import Customers from "./pages/Customers.tsx";
import Reports from "./pages/Reports.tsx";
import Settings from "./pages/Settings.tsx";
import Help from "./pages/Help.tsx";
import Users from "./pages/Users.tsx";
import Setup from "./pages/Setup.tsx";
import SetupRequired from "./pages/SetupRequired.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <RequireRole roles={["admin"]}>
                <Index />
              </RequireRole>
            }
          />
          <Route
            path="/pos"
            element={
              <RequireRole roles={["admin", "sales"]}>
                <POS />
              </RequireRole>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireRole roles={["admin", "sales"]}>
                <Orders />
              </RequireRole>
            }
          />
          <Route
            path="/products"
            element={
              <RequireRole roles={["admin"]}>
                <Products />
              </RequireRole>
            }
          />
          <Route
            path="/categories"
            element={
              <RequireRole roles={["admin"]}>
                <Categories />
              </RequireRole>
            }
          />
          <Route
            path="/customers"
            element={
              <RequireRole roles={["admin"]}>
                <Customers />
              </RequireRole>
            }
          />
          <Route
            path="/reports"
            element={
              <RequireRole roles={["admin"]}>
                <Reports />
              </RequireRole>
            }
          />
          <Route
            path="/settings"
            element={
              <RequireRole roles={["admin"]}>
                <Settings />
              </RequireRole>
            }
          />
          <Route
            path="/users"
            element={
              <RequireRole roles={["admin"]}>
                <Users />
              </RequireRole>
            }
          />
          <Route
            path="/help"
            element={
              <RequireRole roles={["admin", "sales"]}>
                <Help />
              </RequireRole>
            }
          />
          <Route
            path="/setup"
            element={
                <Setup />
            }
          />
          <Route
            path="/setup-required"
            element={
              <RequireRole roles={["sales"]}>
                <SetupRequired />
              </RequireRole>
            }
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
