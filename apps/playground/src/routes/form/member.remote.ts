import { invalid } from "@sveltejs/kit";
import { form } from "$app/server";
import { memberSchema, wait } from "./member.js";

/** Saves a member. It refuses one address at its field, and one name for the form as a whole. */
export const saveMember = form(memberSchema, async (member, issue) => {
  await wait(600);
  if (member.email === "taken@example.com") {
    invalid(issue.email("This address is already a member."));
  }
  if (member.name.trim().toLowerCase() === "closed") invalid("The list is closed.");
  return { id: 42, name: member.name, team: member.team };
});
