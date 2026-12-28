export const classes = ["Play Group", "Pre-KG", "LKG", "UKG"] as const;
export type ClassName = (typeof classes)[number];

export type Student = {
  id: string;
  parentId?: number;
  name: string;
  className: ClassName;
  gender?: string;
  admissionNumber?: string;
  dob: string;
  joined: string;
  parent: string;
  phone: string;
  whatsapp: string;
  emergency: string;
  guardianRelationship?: string;
  email?: string;
  address?: string;
  status: "Active" | "Left";
  documents: string[];
  activities: string[];
  daycare: boolean;
  notes?: string;
};

const first = [
  "DEV",
  "T.A.DHRUVESH AADHIV",
  "MONIKA S",
  "DHANISHA",
  "R. AADHIRA",
  "R. AADHIRAN",
  "J.JHANVI",
  " CH.MANJUNADH",
  "DIYAZHINI K",
];
const last = ["", "", "", "", "", "", "", "", ""];
// const parents = ["Suresh", "Lakshmi", "Ravi", "Priya", "Anand", "Deepa", "Karthik", "Sangeetha", "Vijay"];
const acts = ["Dance", "Music", "Art & Craft", "Karate", "Chess", "Abacus"];

// export const initialStudents: Student[] = Array.from({ length: 36 }, (_, i) => {
//   const cls = classes[i % classes.length] as ClassName;
//   const ln = last[i % last.length] as string;
//   const age = 2 + (i % classes.length);
//   const ph = `98${String(41000000 + i * 137291).slice(0, 8)}`;
//   return {
//     id: `S${1001 + i}`,
//     name: `${first[i % first.length]} ${ln}`,
//     className: cls,
//     dob: `${String((i % 27) + 1).padStart(2, "0")}/${String((i % 12) + 1).padStart(2, "0")}/${2024 - age}`,
//     joined: `${String((i % 25) + 3).padStart(2, "0")}/06/${2023 + (i % 3)}`,
//     parent: `${parents[i % parents.length]} ${ln}`,
//     phone: `+91 ${ph.slice(0, 5)} ${ph.slice(5)}`,
//     whatsapp: `+91 ${ph.slice(0, 5)} ${ph.slice(5)}`,
//     emergency: `${parents[(i + 3) % parents.length]} (Uncle) · +91 90031 ${String(20000 + i * 311).slice(0, 5)}`,
//     status: i % 11 === 10 ? "Left" : "Active",
//     documents: ["Birth certificate", "Aadhaar", ...(i % 2 ? ["Transfer certificate"] : [])],
//     activities: [acts[i % acts.length] as string, ...(i % 3 === 0 ? [acts[(i + 2) % acts.length] as string] : [])],
//     daycare: i % 3 === 0,
//   };
// });

export const initialStudents: Student[] = [
  {
    id: "S202601",
    name: "DEV",
    className: "Play Group",
    dob: "12/03/2021",
    joined: "10/06/2025",
    parent: "Sakthi",
    phone: "+91 82205 69546",
    whatsapp: "+91 82205 69546",
    emergency: " · +91 ",
    status: "Active",
    documents: ["Birth certificate", "Aadhaar"],
    activities: ["Dance"],
    daycare: true,
  },
  {
    id: "S202602",
    name: "T.A.DHRUVESH AADHIV",
    className: "Pre-KG",
    dob: "09/10/2022",
    joined: "12/06/2024",
    parent: "T.C.ARAVIND VENKATESH",
    phone: "+91 95975 47618",
    whatsapp: "+91 95975 47618",
    emergency: " · +91 88707 11077",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202603",
    name: "MONIKA S",
    className: "UKG",
    dob: "14/07/2021",
    joined: "12/06/2024",
    parent: "S.SATHIYARAJ",
    phone: "+91 97917 60259",
    whatsapp: "+91 97917 60259",
    emergency: " · +91 95975 47618",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202604",
    name: "DHANISHA",
    className: "Play Group",
    dob: "04/03/2025",
    joined: "12/06/2024",
    parent: "R.JAGATEESH",
    phone: "+91 90033 40005",
    whatsapp: "+91 90033 40005",
    emergency: " · +91 70108 56568",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: true,
  },
  {
    id: "S202605",
    name: "R. AADHIRA",
    className: "Play Group",
    dob: "21/04/2023",
    joined: "12/06/2024",
    parent: "K.RAJESH KUMAR",
    phone: "+91 8072333768",
    whatsapp: "+91 8072333768",
    emergency: " · +91 9150896494",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202606",
    name: "R. AADHIRAN",
    className: "Play Group",
    dob: "21/04/2023",
    joined: "12/06/2024",
    parent: "K.RAJESH KUMAR",
    phone: "+91 8072333768",
    whatsapp: "+91 8072333768",
    emergency: " · +91 9150896494",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202607",
    name: "J.JHANVI",
    className: "Pre-KG",
    dob: "16/05/2023",
    joined: "12/06/2024",
    parent: "J.JEROLD ANTONY",
    phone: "+91 63834 45145",
    whatsapp: "+91 63834 45145",
    emergency: " · +91 99446 88654",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: true,
  },
  {
    id: "S202608",
    name: "CH.MANJUNADH",
    className: "Pre-KG",
    dob: "23/09/2022",
    joined: "12/06/2024",
    parent: "CH RAJESH",
    phone: "+91 7661963782",
    whatsapp: "+91 7661963782",
    emergency: " · +91 9182325622",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202609",
    name: "DIYAZHINI K",
    className: "Pre-KG",
    dob: "28/04/2023",
    joined: "12/06/2024",
    parent: "KARTHIC T G",
    phone: "+91 80722 41627",
    whatsapp: "+91 80722 41627",
    emergency: " · +91 86430 99253",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
  {
    id: "S202610",
    name: "TULASI",
    className: "Pre-KG",
    dob: "",
    joined: "12/06/2024",
    parent: "",
    phone: "",
    whatsapp: "",
    emergency: " ",
    status: "Active",
    documents: ["Birth certificate"],
    activities: ["Karate", "Chess"],
    daycare: false,
  },
];

export const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
