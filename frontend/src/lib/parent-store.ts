import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";

export interface Parent {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  whatsappNumber: string;
}

export type ParentInput = Omit<Parent, "id">;

const DEMO_PARENT_KEY = "demo_parents";
const isDemoMode = () => typeof window !== "undefined" && hasLocalDemoSession();
const getToken = () =>
  typeof window === "undefined"
    ? undefined
    : (sessionStorage.getItem("schoolCrmToken") ?? undefined);

function readDemoParents(): Parent[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DEMO_PARENT_KEY) ?? "[]");
    return Array.isArray(value) ? (value as Parent[]) : [];
  } catch {
    return [];
  }
}

function writeDemoParents(parents: Parent[]) {
  localStorage.setItem(DEMO_PARENT_KEY, JSON.stringify(parents));
}

export async function loadParents(): Promise<Parent[]> {
  if (isDemoMode()) return readDemoParents();
  return apiRequest<Parent[]>("/parents", { token: getToken() });
}

export async function getParent(id: number): Promise<Parent> {
  if (isDemoMode()) {
    const parent = readDemoParents().find((item) => item.id === id);
    if (!parent) throw new Error("Parent not found.");
    return parent;
  }
  return apiRequest<Parent>(`/parents/${id}`, { token: getToken() });
}

export async function createParent(parent: ParentInput): Promise<Parent> {
  if (!parent.name.trim()) throw new Error("Parent name is required.");
  const normalized = {
    name: parent.name.trim(),
    phone: parent.phone.trim(),
    email: parent.email.trim(),
    address: parent.address.trim(),
    whatsappNumber: parent.whatsappNumber.trim(),
  };
  if (isDemoMode()) {
    const parents = readDemoParents();
    const created = { ...normalized, id: Date.now() };
    writeDemoParents([...parents, created]);
    return created;
  }
  return apiRequest<Parent>("/parents", {
    method: "POST",
    token: getToken(),
    body: JSON.stringify(normalized),
  });
}

export async function updateParent(id: number, parent: ParentInput): Promise<Parent> {
  if (!parent.name.trim()) throw new Error("Parent name is required.");
  const normalized = {
    name: parent.name.trim(),
    phone: parent.phone.trim(),
    email: parent.email.trim(),
    address: parent.address.trim(),
    whatsappNumber: parent.whatsappNumber.trim(),
  };
  if (isDemoMode()) {
    const parents = readDemoParents();
    const index = parents.findIndex((item) => item.id === id);
    if (index < 0) throw new Error("Parent not found.");
    const updated = { ...normalized, id };
    parents[index] = updated;
    writeDemoParents(parents);
    return updated;
  }
  return apiRequest<Parent>(`/parents/${id}`, {
    method: "PUT",
    token: getToken(),
    body: JSON.stringify(normalized),
  });
}

export async function deleteParent(id: number): Promise<void> {
  if (isDemoMode()) {
    writeDemoParents(readDemoParents().filter((parent) => parent.id !== id));
    return;
  }
  await apiRequest<void>(`/parents/${id}`, {
    method: "DELETE",
    token: getToken(),
  });
}
