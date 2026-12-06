import {
  Checkbox,
  CheckboxGroup,
  Combobox,
  MultiSelect,
  RadioGroup,
  SegmentedControl,
  Select,
  Switch,
} from "@privaty/ui";
import { chosen, hands, loose, one, pressed, type Loose } from "./gestures.fixture.js";
import type { Wired } from "./sheet.fixture.js";

const words = ["One", "Two", "Three"];
const numbers = words.map((label, at) => ({ value: at + 1, label }));

// A box has two states: what the user makes of it is refused, and a script sets it back.
const box = {
  wire: (form, heard) => form.checked("agreed", heard),
  start: { agreed: true },
  next: { agreed: false },
  third: { agreed: true },
  // A remote form is sent no box that is not checked: its rules find nothing where `false` was.
  refuses: (values) => values.agreed !== true,
  edit: pressed('input[type="checkbox"]'),
} satisfies Partial<Wired>;

/** A control that holds one of the options, as a word and as a number. */
function single(id: string, component: Loose, edit: Wired["edit"]): Wired[] {
  return [
    {
      id,
      component,
      given: { options: words },
      wire: (form, heard) => form.field("text", heard),
      start: { text: "One" },
      next: { text: "Two" },
      third: { text: "Three" },
      edit,
    },
    {
      id: `${id} of numbers`,
      component,
      given: { options: numbers },
      wire: (form, heard) => form.number("count", heard),
      start: { count: 1 },
      next: { count: 2 },
      third: { count: 3 },
      edit,
    },
  ];
}

/** A control that holds several of the options. */
function several(id: string, component: Loose, edit: Wired["edit"]): Wired[] {
  return [
    {
      id,
      component,
      given: { options: words },
      wire: (form, heard) => form.list("picked", heard),
      start: { picked: ["One"] },
      next: { picked: ["One", "Two"] },
      third: { picked: ["Three"] },
      edit,
    },
    {
      id: `${id} of numbers`,
      component,
      given: { options: numbers },
      wire: (form, heard) => form.list("ids", { ...heard, of: "number" }),
      start: { ids: [1] },
      next: { ids: [1, 2] },
      third: { ids: [3] },
      edit,
    },
  ];
}

const typedChoice: Wired["edit"] = async (root) => {
  const user = await hands();
  await user.fill(one(root, '[data-ui="combobox.input"]'), "Two");
  await user.click(one(root, '[role="option"]'));
};

/** The controls a choice is made in. */
export const chosenControls: Wired[] = [
  { ...box, id: "Checkbox", component: loose(Checkbox) },
  { ...box, id: "Switch", component: loose(Switch) },
  ...several("CheckboxGroup", loose(CheckboxGroup), pressed('input[type="checkbox"]', 1)),
  ...single("RadioGroup", loose(RadioGroup), pressed('input[type="radio"]', 1)),
  ...single(
    "SegmentedControl",
    loose(SegmentedControl),
    pressed('[data-ui="segmented-control.segment"]', 1),
  ),
  ...single("Select", loose(Select), chosen('[data-ui="select.trigger"]')),
  ...single("Combobox", loose(Combobox), typedChoice),
  ...several("MultiSelect", loose(MultiSelect), chosen('[data-ui="multi-select.trigger"]')),
];
