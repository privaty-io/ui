import { resolveQueryValue } from "@privaty/ui-query";
import type { PageServerLoad } from "./$types";
import { answerTo, fetched, fetchedParam } from "./suppliers.js";

// The flow of a list a server renders: the address is the source of truth, this reads the
// view out of it, and asks for the rows of that view. Reading one parameter by name is what
// keeps this from running again when another view of the page changes the address.
export const load: PageServerLoad = async ({ url, isDataRequest }) => {
  const { value } = resolveQueryValue(fetched, url.searchParams.get(fetchedParam));
  // An API that takes its time, once the page is there: the table shows that it is loading.
  if (isDataRequest) {
    await new Promise((resolve) => {
      setTimeout(resolve, 500);
    });
  }
  return { answer: answerTo(value) };
};
