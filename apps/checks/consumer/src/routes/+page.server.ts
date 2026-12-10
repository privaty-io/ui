import { validateQuery } from "@privaty/query";
import { arrayQuery } from "@privaty/query/array";
import { resolveQueryValue } from "@privaty/ui-query";
import { orderQuery, orders } from "#lib/orders.js";

const converter = arrayQuery(orderQuery);

export const load = ({ url }) => {
  const { value } = resolveQueryValue({ definition: orderQuery }, url.searchParams.get("q"));
  const unpaid = validateQuery(orderQuery, { where: { paid: { eq: false } } });
  return {
    answer: converter.apply(orders, value),
    unpaid: unpaid.valid ? converter.apply(orders, unpaid.query).total : -1,
  };
};
