import { useEffect, useState } from "react";

export type Role = "admin" | "sales";
export type User = { username: string; name: string; role: Role };
export type StoredUser = User & { password: string };

const SESSION_KEY = "PointSuite.auth";
const USERS_KEY = "PointSuite.users";

const hasPosApi = () => typeof window !== "undefined" && !!window.posApi?.users;
const getUsersApi = () => (hasPosApi() ? window.posApi.users : undefined);

const toStoredUser = (record: { username: string; password: string; name: string; role: Role }): StoredUser => ({
  username: record.username,
  password: record.password,
  name: record.name,
  role: record.role,
});

const SEED_USERS: StoredUser[] = [
  { username: "admin", password: "admin", name: "Amara Mensah", role: "admin" },
  { username: "sales", password: "sales", name: "Joseph Kwame", role: "sales" },
];

const readUsers = (): StoredUser[] => {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return SEED_USERS;
    }
    return JSON.parse(raw) as StoredUser[];
  } catch {
    return SEED_USERS;
  }
};

let users: StoredUser[] = hasPosApi() ? [] : readUsers();
const userListeners = new Set<() => void>();
const writeUsers = (next: StoredUser[]) => {
  users = next;
  localStorage.setItem(USERS_KEY, JSON.stringify(next));
  userListeners.forEach((l) => l());
};

const notifyUsers = () => userListeners.forEach((fn) => fn());

const loadUsers = async (): Promise<void> => {
  const api = getUsersApi();
  if (!api) return;

  try {
    const records = await api.list();
    users = records.map(toStoredUser);
    notifyUsers();
  } catch {
    // fallback to previously cached users if DB call fails
    if (!users.length) {
      users = readUsers();
      notifyUsers();
    }
  }
};

if (typeof window !== "undefined" && hasPosApi()) {
  void loadUsers();
}

export const hasUsers = () => users.length > 0;

// Backwards-compatible export
export const DEMO_USERS = SEED_USERS;

const sessionListeners = new Set<() => void>();
const readSession = (): User | null => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};
let current: User | null = readSession();

export const authStore = {
  get: () => current,
  signIn: async (username: string, password: string): Promise<User | null> => {
    // Ensure users are loaded before attempting sign in
    if (hasPosApi() && users.length === 0) {
      await loadUsers();
    }
    
    const match = users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password,
    );
    if (!match) return null;
    const { password: _pw, ...user } = match;
    current = user;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    sessionListeners.forEach((l) => l());
    return user;
  },
  signOut: () => {
    current = null;
    sessionStorage.removeItem(SESSION_KEY);
    sessionListeners.forEach((l) => l());
  },
  subscribe: (fn: () => void) => {
    sessionListeners.add(fn);
    return () => sessionListeners.delete(fn);
  },
};

export const usersStore = {
  list: (): StoredUser[] => users,
  create: (u: StoredUser): { ok: boolean; error?: string } => {
    const username = u.username.trim().toLowerCase();
    if (!username) return { ok: false, error: "Username is required" };
    if (username.length < 3) return { ok: false, error: "Username must be at least 3 characters" };
    if (!/^[a-z0-9_.-]+$/.test(username))
      return { ok: false, error: "Use lowercase letters, numbers, _ . -" };
    if (users.some((x) => x.username === username))
      return { ok: false, error: "Username already exists" };
    if (!u.password || u.password.length < 4)
      return { ok: false, error: "Password must be at least 4 characters" };
    if (!u.name.trim()) return { ok: false, error: "Display name is required" };
    writeUsers([...users, { ...u, username, name: u.name.trim() }]);
    return { ok: true };
  },
  update: (
    username: string,
    patch: Partial<Omit<StoredUser, "username">>,
  ): { ok: boolean; error?: string } => {
    const idx = users.findIndex((x) => x.username === username);
    if (idx === -1) return { ok: false, error: "User not found" };
    if (patch.password !== undefined && patch.password && patch.password.length < 4)
      return { ok: false, error: "Password must be at least 4 characters" };
    if (patch.name !== undefined && !patch.name.trim())
      return { ok: false, error: "Display name is required" };
    const next = [...users];
    next[idx] = { ...next[idx], ...patch, name: (patch.name ?? next[idx].name).trim() };
    writeUsers(next);
    // Sync current session if it's the same user
    if (current?.username === username) {
      const { password: _pw, ...u } = next[idx];
      current = u;
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      sessionListeners.forEach((l) => l());
    }
    return { ok: true };
  },
  remove: (username: string): { ok: boolean; error?: string } => {
    if (!users.some((x) => x.username === username))
      return { ok: false, error: "User not found" };
    const adminCount = users.filter((x) => x.role === "admin").length;
    const target = users.find((x) => x.username === username)!;
    if (target.role === "admin" && adminCount <= 1)
      return { ok: false, error: "Cannot delete the last admin" };
    writeUsers(users.filter((x) => x.username !== username));
    return { ok: true };
  },
  subscribe: (fn: () => void) => {
    userListeners.add(fn);
    return () => userListeners.delete(fn);
  },
};

export function useAuth() {
  const [user, setUser] = useState<User | null>(authStore.get());
  useEffect(() => {
    const unsub = authStore.subscribe(() => setUser(authStore.get()));
    return () => {
      unsub();
    };
  }, []);
  return user;
}

export function useUsers() {
  const [list, setList] = useState<StoredUser[]>(usersStore.list());
  useEffect(() => {
    const unsub = usersStore.subscribe(() => setList([...usersStore.list()]));
    return () => {
      unsub();
    };
  }, []);
  return list;
}

export const ROLE_ACCESS: Record<string, Role[]> = {
  "/": ["admin"],
  "/pos": ["admin", "sales"],
  "/orders": ["admin", "sales"],
  "/products": ["admin"],
  "/categories": ["admin"],
  "/users": ["admin"],
};

export const canAccess = (path: string, role: Role | undefined) => {
  if (!role) return false;
  const allowed = ROLE_ACCESS[path];
  return allowed ? allowed.includes(role) : true;
};
