export const classes = ["Play Group", "Nursery", "LKG", "UKG", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5"] as const;
export type ClassName = (typeof classes)[number];

export type Student = {
  id: string;
  name: string;
  className: ClassName;
  dob: string;
  joined: string;
  parent: string;
  phone: string;
  whatsapp: string;
  emergency: string;
  status: "Active" | "Left";
  documents: string[];
  activities: string[];
  daycare: boolean;
};

const first = ["Aarav", "Diya", "Vihaan", "Ananya", "Arjun", "Saanvi", "Ishaan", "Meera", "Kabir", "Aditi", "Rohan", "Kavya", "Dev", "Nila", "Aryan", "Tara", "Krish", "Riya"];
const last = ["Kumar", "Sharma", "Iyer", "Reddy", "Nair", "Menon", "Patel", "Rao", "Pillai"];
const parents = ["Suresh", "Lakshmi", "Ravi", "Priya", "Anand", "Deepa", "Karthik", "Sangeetha", "Vijay"];
const acts = ["Dance", "Music", "Art & Craft", "Karate", "Chess", "Abacus"];

export const initialStudents: Student[] = Array.from({ length: 36 }, (_, i) => {
  const cls = classes[i % classes.length] as ClassName;
  const ln = last[i % last.length] as string;
  const age = 2 + (i % classes.length);
  const ph = `98${String(41000000 + i * 137291).slice(0, 8)}`;
  return {
    id: `S${1001 + i}`,
    name: `${first[i % first.length]} ${ln}`,
    className: cls,
    dob: `${String((i % 27) + 1).padStart(2, "0")}/${String((i % 12) + 1).padStart(2, "0")}/${2024 - age}`,
    joined: `${String((i % 25) + 3).padStart(2, "0")}/06/${2023 + (i % 3)}`,
    parent: `${parents[i % parents.length]} ${ln}`,
    phone: `+91 ${ph.slice(0, 5)} ${ph.slice(5)}`,
    whatsapp: `+91 ${ph.slice(0, 5)} ${ph.slice(5)}`,
    emergency: `${parents[(i + 3) % parents.length]} (Uncle) · +91 90031 ${String(20000 + i * 311).slice(0, 5)}`,
    status: i % 11 === 10 ? "Left" : "Active",
    documents: ["Birth certificate", "Aadhaar", ...(i % 2 ? ["Transfer certificate"] : [])],
    activities: [acts[i % acts.length] as string, ...(i % 3 === 0 ? [acts[(i + 2) % acts.length] as string] : [])],
    daycare: i % 3 === 0,
  };
});

export const initials = (n: string) => n.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
