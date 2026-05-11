import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useSettings } from "@/lib/posStore";
import { usersStore } from "@/lib/auth";

const Setup = () => {
  const [settings, updateSettings] = useSettings();
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const nav = useNavigate();

  const getSettingsApi = () => {
    const settingsApi = window.posApi?.settings;
    if (!settingsApi) {
      toast.error("Settings bridge is not loaded", {
        description: "Restart the Electron app so preload.js exposes settings storage.",
      });
    }
    return settingsApi;
  };

  const getUsersApi = () => {
    const usersApi = window.posApi?.users;
    if (!usersApi) {
      toast.error("Users bridge is not loaded", {
        description: "Restart the Electron app so preload.js exposes settings storage.",
      });
    }
    return usersApi;
  }

  useEffect(() => {
    if (settings?.store_name) {
      nav("/", { replace: true });
      return;
    }

    if (settings) {
      setStoreName(settings.store_name || "");
      setStoreAddress(settings.store_address || "");
      setStorePhone(settings.phone || "");
      setStoreEmail(settings.email || "");
    }
  }, [settings, nav]);

  const handleSave = async () => {
    if (!storeName.trim()) {
      return toast.error("Store name is required.");
    }
    if (!adminName.trim()) {
      return toast.error("Admin name is required.");
    }
    if (!adminUsername.trim()) {
      return toast.error("Admin username is required.");
    }
    if (adminUsername.trim().length < 5) {
      return toast.error("Admin username must be at least 5 characters.");
    }
    if (!adminPassword.trim()) {
      return toast.error("Admin password is required.");
    }
    if (adminPassword.length < 6) {
      return toast.error("Admin password must be at least 6 characters.");
    }
    if (adminPassword !== confirmPassword) {
      return toast.error("Passwords do not match.");
    }

    const settingsApi = getSettingsApi();
    const usersApi = getUsersApi();
    if (!settingsApi || !usersApi) {
      toast.error("Database connection not available");
      return;
    }

    setSaving(true);
    try {
      // First check if settings exist
      const existingSettings = await settingsApi.get("default");

      const settingsResult = await settingsApi.update("default", {
        store_name: storeName.trim(),
        store_address: storeAddress.trim(),
        email: storeEmail.trim(),
        phone: storePhone.trim(),
        currency_type: "NGN",
        tax_rate: 0,
        receipt_footer: "Thank You!",
        notify_low_stock: 1,
        notify_orders: 1,
        print_auto: 1,
        accept_card: 1,
        accept_pos: 1,
        accept_transfer: 1,
      });
      console.log("Settings update result:", settingsResult);

      const userResult = await usersApi.create({
        username: adminUsername.trim(),
        name: adminName.trim(),
        role: "admin",
        password: adminPassword,
      });
      toast.success("Store setup complete.");
      nav("/", { replace: true });
    } catch (error) {
      console.error("Failed to save setup data", error);
      toast.error("Unable to save store information.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-2xl p-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold">Welcome to PointSuite POS</h1>
              <p className="text-sm text-muted-foreground">
                Let’s set up your store profile before you start using the terminal.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="store-name">Store name</Label>
              <Input
                id="store-name"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-address">Store address</Label>
              <Input
                id="store-address"
                value={storeAddress}
                onChange={(event) => setStoreAddress(event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="store-phone">Phone</Label>
              <Input
                id="store-phone"
                value={storePhone}
                onChange={(event) => setStorePhone(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-email">Email</Label>
              <Input
                id="store-email"
                type="email"
                value={storeEmail}
                onChange={(event) => setStoreEmail(event.target.value)}
              />
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <h2 className="mb-4 text-lg font-semibold">Admin Credentials</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="admin-username">Admin name</Label>
                <Input
                  id="admin-username"
                  value={adminName}
                  onChange={(event) => setAdminName(event.target.value)}
                  placeholder="Enter full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-username">Admin username</Label>
                <Input
                  id="admin-username"
                  value={adminUsername}
                  onChange={(event) => setAdminUsername(event.target.value)}
                  placeholder="At least 5 characters"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-password">Admin password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  value={adminPassword}
                  onChange={(event) => setAdminPassword(event.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Label htmlFor="confirm-password">Confirm password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter password"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Keep these credentials secure. You'll use them to log in to the admin panel.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Store information will be shown on receipts and all store reports.
            </p>
            <Button onClick={handleSave} disabled={saving} className="bg-gradient-gold text-primary-foreground">
              {saving ? "Saving..." : "Save store info"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Setup;
