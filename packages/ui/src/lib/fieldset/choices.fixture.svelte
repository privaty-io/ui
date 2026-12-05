<!-- A fieldset that places its labels at the start, around a text control and two controls
     that have their label beside them. -->
<script lang="ts">
  import Checkbox from "../checkbox/checkbox.svelte";
  import Switch from "../switch/switch.svelte";
  import TextInput from "../text-input/text-input.svelte";
  import Fieldset from "./fieldset.svelte";
</script>

<Fieldset label="Settings" labelPlacement="start">
  <TextInput label="Name" />
  <Checkbox label="Remember" />
  <Switch label="Notify" />
</Fieldset>
