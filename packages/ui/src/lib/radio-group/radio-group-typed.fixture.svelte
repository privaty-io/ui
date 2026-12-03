<!-- Options as a project writes them, each with a value of the type the options give it. The
     type check of this file is half the test: a binding below that did not fit would fail it. -->
<script lang="ts">
  import CheckboxGroup from "../checkbox-group/checkbox-group.svelte";
  import { toOptions } from "../collection/options.js";
  import RadioGroup from "./radio-group.svelte";

  const sizes = ["s", "m", "l"] as const;
  const plans = [
    { value: 1, label: "Free", seats: 1 },
    { value: 2, label: "Team", seats: 10 },
  ];
  const users = [
    { id: 7, name: "Ada", team: "Core" },
    { id: 9, name: "Bo", team: "Docs" },
  ];
  const owners = toOptions(users, { value: "id", label: "name", group: "team" });

  let written = $state<string | null>(null);
  let size = $state<(typeof sizes)[number] | null>("m");
  let plan = $state<number | null>(1);
  let owner = $state<number | null>(null);
  let days = $state<string[]>(["Mon"]);
  let seats = $state(0);
  let team = $state("");
</script>

<RadioGroup label="Written here" options={["one", "two"]} bind:value={written} />
<RadioGroup label="Size" options={sizes} bind:value={size} />
<RadioGroup
  label="Plan"
  options={plans}
  bind:value={plan}
  onvaluechange={(_, { option }) => {
    seats = option.seats;
  }}
>
  {#snippet option({ option, selected })}
    {option.label}: {option.seats}{selected ? " (chosen)" : ""}
  {/snippet}
</RadioGroup>
<RadioGroup
  label="Owner"
  options={owners}
  bind:value={owner}
  onvaluechange={(_, { option }) => {
    team = option.item.team;
  }}
/>
<CheckboxGroup label="Days" options={["Mon", "Tue", "Wed"]} bind:value={days} />

<output data-test="state"
  >{JSON.stringify({ written, size, plan, owner, days, seats, team })}</output
>
