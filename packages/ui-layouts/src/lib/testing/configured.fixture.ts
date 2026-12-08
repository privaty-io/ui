import type { PartialUiConfig } from "@privaty/ui";

/** The layouts inside a config of the test's own. */
export interface ConfiguredPage {
  /** A config around everything, read once. */
  config?: PartialUiConfig;
  /** A centered page in the frame, where a page stands otherwise. */
  centered?: boolean;
  /** The current path, as the frame is told. */
  path?: string;
}
