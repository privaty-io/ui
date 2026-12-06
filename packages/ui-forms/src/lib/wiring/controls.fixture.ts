import { chosenControls } from "./controls-chosen.fixture.js";
import { datedControls } from "./controls-dated.fixture.js";
import { typedControls } from "./controls-typed.fixture.js";
import type { Wired } from "./sheet.fixture.js";

/**
 * Every form control of core, each wired by the one of the five methods that is for it. A new
 * control joins here, and goes through what the others do.
 */
export const controls: Wired[] = [...typedControls, ...chosenControls, ...datedControls];
