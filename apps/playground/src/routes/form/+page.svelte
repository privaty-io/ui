<script lang="ts">
  import { Tile } from "@privaty/ui";
  import ApiForm from "./ApiForm.svelte";
  import DialogForm from "./DialogForm.svelte";
  import RemoteMemberForm from "./RemoteMemberForm.svelte";
</script>

<h1 class="sr-only">Form</h1>

<Tile
  title="A form on an API"
  description="Made with createForm. Messages show once a field is left or a submit was tried. The server refuses taken@example.com at its field and the name “closed” for the form as a whole, and the name “offline” fails as a lost connection does."
>
  <ApiForm />
</Tile>

<Tile
  title="The same form on a remote function"
  description="Made with remoteForm, on SvelteKit's own form. The fields, the buttons and the error are the same markup. The server refuses the same address and the same name."
>
  <RemoteMemberForm />
</Tile>

<Tile
  title="In a dialog"
  description="The form is in the body and its buttons are in the footer, outside the form's element. The name “offline” fails."
>
  <DialogForm />
</Tile>
