import { useMemo, useState } from "react";
import { Search, UserPlus, Pencil, Trash2, ShieldCheck, ShoppingCart, Users as UsersIcon, KeyRound, ChevronLeft, ChevronRight } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/pos/AppSidebar";
import { TopBar } from "@/components/pos/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { useAuth, useUsers, usersStore, type Role, type StoredUser } from "@/lib/auth";

const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const roleBadge: Record<Role, string> = {
  admin: "bg-secondary/15 text-secondary border-secondary/30",
  sales: "bg-primary/10 text-primary border-primary/20",
};

type FormState = {
  username: string;
  name: string;
  role: Role;
  password: string;
};

const empty: FormState = { username: "", name: "", role: "sales", password: "" };

const PAGE_SIZE = 6;

const Users = () => {
  const me = useAuth();
  const users = useUsers();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StoredUser | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [confirmDelete, setConfirmDelete] = useState<StoredUser | null>(null);

  const filtered = useMemo(
    () =>
      users.filter(
        (u) =>
          u.username.toLowerCase().includes(search.toLowerCase()) ||
          u.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [users, search],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const paginated = filtered.slice(pageStart, pageEnd);
  const showingStart = filtered.length === 0 ? 0 : pageStart + 1;
  const showingEnd = Math.min(pageEnd, filtered.length);

  const stats = useMemo(() => {
    const admins = users.filter((u) => u.role === "admin").length;
    const sales = users.filter((u) => u.role === "sales").length;
    return [
      { label: "Total users", value: users.length, icon: UsersIcon, accent: "text-primary bg-primary/10" },
      { label: "Administrators", value: admins, icon: ShieldCheck, accent: "text-secondary bg-secondary/15" },
      { label: "Sales associates", value: sales, icon: ShoppingCart, accent: "text-success bg-success/10" },
    ];
  }, [users]);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (u: StoredUser) => {
    setEditing(u);
    setForm({ username: u.username, name: u.name, role: u.role, password: "" });
    setOpen(true);
  };

  const handleSave = () => {
    if (editing) {
      const patch: Partial<Omit<StoredUser, "username">> = {
        name: form.name,
        role: form.role,
      };
      if (form.password.trim()) patch.password = form.password;
      const res = usersStore.update(editing.username, patch);
      if (!res.ok) return toast.error(res.error ?? "Update failed");
      toast.success("User updated");
    } else {
      const res = usersStore.create({
        username: form.username,
        name: form.name,
        role: form.role,
        password: form.password,
      });
      if (!res.ok) return toast.error(res.error ?? "Create failed");
      toast.success("User created");
    }
    setOpen(false);
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    const res = usersStore.remove(confirmDelete.username);
    if (!res.ok) {
      toast.error(res.error ?? "Delete failed");
    } else {
      toast.success("User deleted");
    }
    setConfirmDelete(null);
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          {/*<TopBar />*/}
          <main className="flex h-screen min-h-0 flex-col gap-6 overflow-hidden p-4 md:p-6 animate-fade-in">
            <div className="shrink-0 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground">User management</h1>
                <p className="text-sm text-muted-foreground">
                  Create staff accounts and assign Admin or Sales privileges.
                </p>
              </div>
              <Button onClick={openCreate} className="gap-2 bg-gradient-gold text-primary-foreground shadow-gold">
                <UserPlus className="h-4 w-4" />
                Add user
              </Button>
            </div>

            <div className="shrink-0 grid grid-cols-1 gap-4 sm:grid-cols-3">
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

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="shrink-0 flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
                <div className="relative md:w-80">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or username…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="h-10 rounded-full pl-9"
                  />
                </div>
                <Badge variant="outline" className="self-start md:self-auto">
                  {filtered.length} of {users.length} users
                </Badge>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">User</TableHead>
                      <TableHead className="px-6">Username</TableHead>
                      <TableHead className="px-6">Role</TableHead>
                      <TableHead className="px-6 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((u) => {
                      const isMe = me?.username === u.username;
                      return (
                        <TableRow key={u.username}>
                          <TableCell className="px-6">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs font-semibold">
                                  {initials(u.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="leading-tight">
                                <p className="text-sm font-medium text-foreground">
                                  {u.name}
                                  {isMe && (
                                    <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                                      you
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 font-mono text-xs text-muted-foreground">@{u.username}</TableCell>
                          <TableCell className="px-6">
                            <Badge variant="outline" className={roleBadge[u.role]}>
                              {u.role === "admin" ? "Administrator" : "Sales"}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" onClick={() => openEdit(u)} title="Edit">
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setConfirmDelete(u)}
                                disabled={isMe}
                                title={isMe ? "You can't delete your own account" : "Delete"}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="px-6 h-24 text-center text-sm text-muted-foreground">
                          No users found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="shrink-0 flex flex-col gap-3 border-t border-border p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {showingStart}-{showingEnd} of {filtered.length} users
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full"
                    onClick={() => setPage(Math.max(1, currentPage - 1))}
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
                    onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit user" : "Add user"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update profile, role or reset the password."
                : "Create a new staff account with a role."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="name">Display name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Amara Mensah"
                maxLength={60}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={form.username}
                disabled={!!editing}
                onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
                placeholder="e.g. amara"
                maxLength={32}
                className="font-mono"
              />
              {editing && (
                <p className="text-[11px] text-muted-foreground">Username can't be changed.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select
                value={form.role}
                onValueChange={(v) => setForm({ ...form, role: v as Role })}
              >
                <SelectTrigger id="role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrator — full access</SelectItem>
                  <SelectItem value="sales">Sales — POS + Orders only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center gap-1.5">
                <KeyRound className="h-3 w-3" />
                {editing ? "New password (leave blank to keep)" : "Password"}
              </Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editing ? "••••••" : "Min. 4 characters"}
                maxLength={64}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-gradient-gold text-primary-foreground shadow-gold">
              {editing ? "Save changes" : "Create user"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{confirmDelete?.name}</span> (@
              {confirmDelete?.username}) will lose access immediately. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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

export default Users;
