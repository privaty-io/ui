import type { Component } from "svelte";
import Calendar from "../calendar/calendar.svelte";
import CheckboxGroup from "../checkbox-group/checkbox-group.svelte";
import Checkbox from "../checkbox/checkbox.svelte";
import Combobox from "../combobox/combobox.svelte";
import DateInput from "../date-input/date-input.svelte";
import DatePicker from "../date-picker/date-picker.svelte";
import DateRangePicker from "../date-range-picker/date-range-picker.svelte";
import MonthPicker from "../month-picker/month-picker.svelte";
import MultiSelect from "../multi-select/multi-select.svelte";
import NumberInput from "../number-input/number-input.svelte";
import PasswordInput from "../password-input/password-input.svelte";
import RadioGroup from "../radio-group/radio-group.svelte";
import SearchInput from "../search-input/search-input.svelte";
import SegmentedControl from "../segmented-control/segmented-control.svelte";
import Select from "../select/select.svelte";
import Switch from "../switch/switch.svelte";
import TagsInput from "../tags-input/tags-input.svelte";
import TextInput from "../text-input/text-input.svelte";
import Textarea from "../textarea/textarea.svelte";
import TimeInput from "../time-input/time-input.svelte";
import TimePicker from "../time-picker/time-picker.svelte";
import WeekPicker from "../week-picker/week-picker.svelte";

// Every form control of the library, with what it needs to render. What a test holds all of
// them to (the frame of the field, the look of a field that is busy) goes through this table.

export type Loose = Component<Record<string, unknown>>;
export const options = ["One", "Two"];
export const controls: [string, Loose, Record<string, unknown>][] = (
  [
    ["text-input", TextInput, {}],
    ["textarea", Textarea, {}],
    ["password-input", PasswordInput, {}],
    ["search-input", SearchInput, {}],
    ["number-input", NumberInput, {}],
    ["checkbox", Checkbox, {}],
    ["switch", Switch, {}],
    ["checkbox-group", CheckboxGroup, { options }],
    ["radio-group", RadioGroup, { options }],
    ["segmented-control", SegmentedControl, { options }],
    ["select", Select, { options }],
    ["multi-select", MultiSelect, { options }],
    ["combobox", Combobox, { options }],
    ["tags-input", TagsInput, {}],
    ["calendar", Calendar, { today: "2026-05-20" }],
    ["date-input", DateInput, {}],
    ["time-input", TimeInput, {}],
    ["date-picker", DatePicker, { today: "2026-05-20" }],
    ["date-range-picker", DateRangePicker, { today: "2026-05-20" }],
    ["month-picker", MonthPicker, { today: "2026-05-20" }],
    ["week-picker", WeekPicker, { today: "2026-05-20" }],
    ["time-picker", TimePicker, {}],
  ] as [string, unknown, Record<string, unknown>][]
).map(([name, component, extra]) => [name, component as Loose, extra]);
