<script lang="ts">
  import { Button, Link, PasswordInput, TextInput } from "@privaty/ui";
  import { CenteredPage } from "@privaty/ui-layouts";
</script>

<CenteredPage title="Sign in" description="With your work account" size="sm">
  <form class="grid gap-ui-field" onsubmit={(event) => event.preventDefault()}>
    <TextInput label="Email" type="email" name="email" autocomplete="username" />
    <PasswordInput label="Password" name="password" autocomplete="current-password" />
    <Button variant="primary" type="submit">Sign in</Button>
  </form>

  {#snippet footer()}
    No account? <Link href="/layouts">Ask the cellar master</Link>
  {/snippet}
</CenteredPage>
