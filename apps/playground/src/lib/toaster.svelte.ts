import type { ToasterPlacement } from "@privaty/ui";

// The one toaster is in the root layout. The toast page says where it stands.
export const toaster = $state<{ placement: ToasterPlacement; maxVisible: number }>({
  placement: "bottom-end",
  maxVisible: 3,
});
