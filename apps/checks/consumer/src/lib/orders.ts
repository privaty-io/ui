import { defineQuery, field, numberOperators, scalar } from "@privaty/query";

export const orderQuery = defineQuery(
  {
    customer: field({ kind: "string" }),
    status: field({
      kind: "string",
      allowedValues: ["open", "shipped", "cancelled"],
      operators: scalar,
    }),
    total: field({ kind: "number", operators: numberOperators }),
    placedOn: field({ kind: "date" }),
    paid: field({ kind: "boolean" }),
  },
  { defaultLimit: 25 },
);

export interface Order {
  id: number;
  customer: string;
  status: string;
  total: number;
  placedOn: string;
  paid: boolean;
}

export const orders: Order[] = [
  {
    id: 1,
    customer: "Nordlys Papir",
    status: "open",
    total: 120,
    placedOn: "2026-09-01",
    paid: false,
  },
  {
    id: 2,
    customer: "Bakkely Mejeri",
    status: "shipped",
    total: 880,
    placedOn: "2026-09-05",
    paid: true,
  },
  {
    id: 3,
    customer: "Fjordens Kaffe",
    status: "cancelled",
    total: 40,
    placedOn: "2026-09-09",
    paid: true,
  },
];
