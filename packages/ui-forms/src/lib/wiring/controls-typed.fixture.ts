import {
  NumberInput,
  PasswordInput,
  SearchInput,
  TagsInput,
  Textarea,
  TextInput,
} from "@privaty/ui";
import { hands, loose, one, pressed, typed } from "./gestures.fixture.js";
import type { Wired } from "./sheet.fixture.js";

const text = {
  wire: (form, heard) => form.field("text", heard),
  start: { text: "Ada" },
  next: { text: "Grace" },
  third: { text: "Edsger" },
} satisfies Partial<Wired>;

/** The controls that are typed into. */
export const typedControls: Wired[] = [
  {
    ...text,
    id: "TextInput",
    component: loose(TextInput),
    edit: typed('[data-ui="text-input.input"]', "Grace"),
  },
  {
    ...text,
    id: "Textarea",
    component: loose(Textarea),
    edit: typed('[data-ui="textarea.input"]', "Grace"),
  },
  {
    ...text,
    id: "PasswordInput",
    component: loose(PasswordInput),
    edit: typed('[data-ui="password-input.input"]', "Grace"),
  },
  {
    ...text,
    id: "SearchInput",
    component: loose(SearchInput),
    // A search commits where it is run or cleared, and `Enter` in a form is a submit attempt.
    next: { text: "" },
    edit: pressed('[data-ui="search-input.clear"]'),
  },
  {
    id: "NumberInput",
    component: loose(NumberInput),
    wire: (form, heard) => form.number("count", heard),
    start: { count: 3 },
    next: { count: 12 },
    third: { count: 40 },
    edit: typed('[data-ui="number-input.input"]', "12"),
  },
  {
    id: "TagsInput",
    component: loose(TagsInput),
    wire: (form, heard) => form.list("picked", heard),
    start: { picked: ["One"] },
    next: { picked: ["One", "Two"] },
    third: { picked: ["Three"] },
    edit: async (root) => {
      one(root, '[data-ui="tags-input.input"]').focus();
      const user = await hands();
      await user.keyboard("Two{Enter}");
    },
  },
];
