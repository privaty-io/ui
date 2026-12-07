// The rows of the playground's tables. Fixed, so that a server and a browser write the same.

export interface Supplier {
  id: number;
  name: string;
  city: string;
  contact: string;
  status: "active" | "paused" | "new";
  orders: number;
  revenue: number;
  note: string;
}

export const cities = [
  "Aarhus",
  "Odense",
  "Aalborg",
  "Esbjerg",
  "Randers",
  "Kolding",
  "Vejle",
  "Horsens",
];
const names = [
  "Nordlys Papir",
  "Hav & Havn Fiskeri",
  "Bakkely Mejeri",
  "Lindholm Trælast",
  "Østergaard Frugt",
  "Fjordens Kaffe",
  "Skovbrynet Honning",
  "Klitgaard Salt",
  "Møllegaardens Mel",
  "Sundby Glasværk",
  "Engholm Uld",
  "Strandvejens Bageri",
  "Kildevang Vand",
  "Brøndby Emballage",
  "Hedegaard Kartofler",
  "Tved Keramik",
  "Limfjordens Østers",
  "Rosenlund Blomster",
];
const notes = [
  "Delivers on Tuesdays and Fridays, before eight in the morning, to the gate at the back.",
  "",
  "Asks for orders a week ahead in December.",
  "New contact from March. The old address still gets the invoices, which has to be changed.",
];
const statuses = ["active", "active", "paused", "new"] as const;

export const suppliers: Supplier[] = names.map((name, index) => ({
  id: index + 1,
  name,
  city: cities[index % cities.length] ?? "",
  contact: `${name.split(" ")[0]?.toLowerCase() ?? "info"}@example.com`,
  status: statuses[index % statuses.length] ?? "active",
  orders: ((index * 37) % 90) + 3,
  revenue: ((index * 7919) % 48000) + 1200,
  note: notes[index % notes.length] ?? "",
}));

export interface Budget {
  id: string;
  product: string;
  code: string;
  months: Record<string, number>;
}

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];

/** Twenty months in two years, each a column of its own. */
export const months: { key: string; label: string; year: string }[] = ["2027", "2028"].flatMap(
  (year) =>
    monthNames.map((label, index) => ({
      key: `${year}-${String(index + 1).padStart(2, "0")}`,
      label,
      year,
    })),
);

const products = ["Rye flour", "Oat flakes", "Sea salt", "Heather honey", "Apple juice", "Butter"];

export const budgets: Budget[] = products.map((product, row) => ({
  id: `p${String(row + 1)}`,
  product,
  code: `A-${String(100 + row * 7)}`,
  months: Object.fromEntries(
    months.map((month, column) => [month.key, ((row + 2) * (column + 3) * 53) % 2400]),
  ),
}));

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const count = new Intl.NumberFormat("en-US");

export const asMoney = (value: unknown): string =>
  typeof value === "number" ? money.format(value) : "";
export const asCount = (value: unknown): string =>
  typeof value === "number" ? count.format(value) : "";
export const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);
