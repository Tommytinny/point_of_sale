import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { TriangleAlert, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authStore, useAuth } from "@/lib/auth";

const SetupRequired = () => {
  const user = useAuth();
  const nav = useNavigate();

  const message = useMemo(() => {
    if (user?.role === "admin") {
      return "The store profile is not set up yet. Complete the store setup to continue.";
    }
    return "The app isn’t configured yet. Ask an administrator to set up the store before using the POS.";
  }, [user]);

  const handleGoToSetup = () => nav("/setup", { replace: true });
  const handleSignOut = () => {
    authStore.signOut();
    nav("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-2xl p-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
              <TriangleAlert className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.16em] text-amber-600">Setup required</p>
              <h1 className="text-3xl font-semibold">Store setup is incomplete</h1>
            </div>
          </div>

          <p className="text-sm leading-7 text-muted-foreground">{message}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            {user?.role === "admin" ? (
              <Button onClick={handleGoToSetup} className="bg-gradient-gold text-primary-foreground">
                Finish store setup
              </Button>
            ) : (
              <Button onClick={handleSignOut} className="bg-secondary text-secondary-foreground">
                Back to login
              </Button>
            )}
            <Button onClick={handleSignOut} variant="outline">
              Sign out
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SetupRequired;
