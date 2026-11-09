
export interface Parent {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  whatsappNumber: string;
}

const API_URL = import.meta.env.VITE_API_URL || "/api";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

const DEMO_PARENT_KEY = "demo_parents";

export async function loadParents(): Promise<Parent[]> {
  if (DEMO_MODE) {
    try {
      return JSON.parse(
        localStorage.getItem(DEMO_PARENT_KEY) || "[]"
      );
    } catch {
      return [];
    }
  }

  const response = await fetch(`${API_URL}/parents`);

  if (!response.ok) {
    throw new Error("Unable to load parents");
  }

  return response.json();
}

export async function createParent(
  parent: Omit<Parent, "id">
): Promise<Parent> {
  if (DEMO_MODE) {
    const parents = JSON.parse(
      localStorage.getItem(DEMO_PARENT_KEY) || "[]"
    );

    const created = {
      ...parent,
      id: Date.now(),
    };

    localStorage.setItem(
      DEMO_PARENT_KEY,
      JSON.stringify([...parents, created])
    );

    return created;
  }

  const response = await fetch(`${API_URL}/parents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parent),
  });

  if (!response.ok) {
    throw new Error("Unable to create parent");
  }

  return response.json();
}
