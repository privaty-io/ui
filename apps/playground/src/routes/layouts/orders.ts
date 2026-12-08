// The orders of the layouts' pages.
export interface Order {
  id: string;
  customer: string;
  due: string;
  lines: [name: string, amount: string][];
}

const customers = [
  "Fromagerie du Lac",
  "Maison Petit",
  "Chez Odile",
  "La Cave de Jeanne",
  "Epicerie Martin",
  "Le Comptoir du Jura",
  "Halle Saint-Pierre",
  "Bistrot des Alpes",
  "Table de Marthe",
  "Cremerie Royale",
  "Aux Trois Meules",
  "Le Panier Savoyard",
];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const goods: [string, string][] = [
  ["Comté, 24 months", "2 wheels"],
  ["Beaufort d'alpage", "1 wheel"],
  ["Reblochon fermier", "12 pieces"],
  ["Bleu d'Auvergne", "3 pieces"],
  ["Morbier", "4 pieces"],
];

export const orders: Order[] = customers.map((customer, index) => ({
  id: String(4711 + index),
  customer,
  due: days.at(index % days.length) ?? "Monday",
  lines: goods.slice(0, 2 + (index % 4)),
}));

export function orderOf(id: string | undefined): Order | undefined {
  return orders.find((order) => order.id === id);
}
