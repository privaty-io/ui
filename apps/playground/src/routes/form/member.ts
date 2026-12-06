import type { StandardSchemaV1 } from "@standard-schema/spec";

// The form of this page, and its rules, written by hand as a Standard Schema: what a schema
// library hands a project. The browser runs them on every edit, and the server before it saves.

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit. A box
// that is not checked sends nothing, so a remote form wants its booleans optional.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type Member = {
  team: number;
  name: string;
  email: string;
  role: string;
  seats?: number;
  from?: string;
  news?: boolean;
};

export const nobody: Member = { team: 7, name: "", email: "", role: "member" };

export const roles = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Administrator" },
  { value: "owner", label: "Owner" },
];

type Issue = StandardSchemaV1.Issue;

function problems(member: Partial<Member>): Issue[] {
  const found: Issue[] = [];
  if ((member.name ?? "").trim() === "") found.push({ message: "Enter a name.", path: ["name"] });
  if (!(member.email ?? "").includes("@")) {
    found.push({ message: "Enter an email address.", path: ["email"] });
  }
  if (typeof member.seats === "number" && (member.seats < 1 || member.seats > 50)) {
    found.push({ message: "Between 1 and 50 seats.", path: ["seats"] });
  }
  return found;
}

export const memberSchema: StandardSchemaV1<Member, Member> = {
  "~standard": {
    version: 1,
    vendor: "playground",
    validate: (value) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the rules below read every key as possibly missing
      const member = value as Member;
      const issues = problems(member);
      return issues.length > 0 ? { issues } : { value: member };
    },
  },
};

export function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
