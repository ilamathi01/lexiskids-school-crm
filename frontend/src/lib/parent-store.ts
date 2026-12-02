import { apiRequest } from "@/api";

export interface Parent {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  whatsappNumber: string;
}

export type ParentInput = Omit<Parent, "id">;

const getToken = () =>
  typeof window === "undefined"
    ? undefined
    : (sessionStorage.getItem("schoolCrmToken") ?? undefined);

export async function loadParents(): Promise<Parent[]> {
  return apiRequest<Parent[]>("/parents", { token: getToken() });
}

export async function getParent(id: number): Promise<Parent> {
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
  return apiRequest<Parent>(`/parents/${id}`, {
    method: "PUT",
    token: getToken(),
    body: JSON.stringify(normalized),
  });
}

export async function deleteParent(id: number): Promise<void> {
  await apiRequest<void>(`/parents/${id}`, {
    method: "DELETE",
    token: getToken(),
  });
}
