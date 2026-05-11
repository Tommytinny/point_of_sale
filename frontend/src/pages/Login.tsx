import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Store, Lock, User as UserIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { authStore, useAuth, hasUsers } from "@/lib/auth";
import { useSettings } from "@/lib/posStore";

const Login = () => {
  const user = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [settings] = useSettings();

  if (!settings) return <div>Loading...</div>;
  if (!settings.store_name) return <Navigate to="/setup" replace />;

  if (user) {
    const from = loc.state?.from && loc.state.from !== "/login" ? loc.state.from : (user.role === "admin" ? "/" : "/pos");
    return <Navigate to={from} replace />;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = await authStore.signIn(username, password);
    if (!u) return toast.error("Invalid credentials");

    const settingsApi = window.posApi?.settings;
    let destination = u.role === "admin" ? "/" : "/pos";

    if (settingsApi) {
      try {
        const settings = await settingsApi.get("default");
        if (!settings || !settings.store_name) {
          destination = u.role === "admin" ? "/setup" : "/setup-required";
        }
        toast.success(`Welcome, ${u.name}`);
      } catch {
        // fallback to normal route if settings API fails
      }
    }

    //toast.success(`Welcome, ${u.name}`);
    nav(destination, { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-emerald-deep p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-primary-foreground/10 shadow-elegant md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-primary-foreground/5 p-10 text-primary-foreground md:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-gold shadow-gold">
              <Store className="h-6 w-6 text-secondary-foreground" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold">{settings?.store_name || "PointSuite POS"}</p>
              <p className="text-xs text-primary-foreground/60">Supermarket Suite</p>
            </div>
          </div>
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-semibold leading-tight">
              Sign in to your<br />point of sale terminal.
            </h1> 
          </div>
          <p className="text-[11px] text-primary-foreground/40">© PointSuite Tech · Branch 04</p>
        </div>

        <Card className="rounded-none border-0 bg-card p-8 md:p-10">
          <div className="mb-6 flex items-center gap-3 md:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-gold shadow-gold">
              <Store className="h-5 w-5 text-secondary-foreground" />
            </div>
            <div>
                <p className="font-display text-base font-semibold">{settings?.store_name || "PointSuite POS"}</p>
            </div>
          </div>
          <h2 className="font-display text-2xl font-semibold text-foreground">Welcome back</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter your credentials to access the terminal.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="u" className="text-xs">Username</Label>
              <div className="relative mt-1">
                <UserIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="u"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or sales"
                  className="h-11 rounded-xl pl-9"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="p" className="text-xs">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="p"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="h-11 rounded-xl pl-9"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-gradient-gold font-semibold text-secondary-foreground shadow-gold hover:opacity-95"
            >
              Sign in
            </Button>
          </form>
         
        </Card>
      </div>
    </div>
  );
};

export default Login;
