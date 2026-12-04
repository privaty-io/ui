<!-- Options as a project writes them, each with a value of the type the options give it. The
     type check of this file is half the test: a binding below that did not fit would fail it. -->
<script lang="ts">
  import { toOptions } from "../collection/options.js";
  import Select from "./select.svelte";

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
  let seats = $state(0);
  let team = $state("");
  let cleared = $state(false);
</script>

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  <Select label="Written here" options={["one", "two"]} bind:value={written} />
  <Select label="Size" options={sizes} bind:value={size} />
  <Select
    label="Plan"
    options={plans}
    bind:value={plan}
    searchable
    filter={(option, query) => String(option.seats) === query}
    onvaluechange={(next, { option }) => {
      seats = option?.seats ?? 0;
      cleared = next === null;
    }}
  >
    {#snippet option({ option, selected })}
      <span data-test-label>{option.label}: {option.seats}{selected ? " (chosen)" : ""}</span>
    {/snippet}
    {#snippet selection({ option })}
      {option.label} with {option.seats}
    {/snippet}
  </Select>
  <Select
    label="Owner"
    options={owners}
    bind:value={owner}
    onvaluecommit={(_, { option }) => {
      team = option?.item.team ?? "";
    }}
  />
</div>

<output data-test="state"
  >{JSON.stringify({ written, size, plan, owner, seats, team, cleared })}</output
>
