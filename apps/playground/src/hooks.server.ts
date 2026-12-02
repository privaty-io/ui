import { defaultThemeCookie, parseThemePreference, themeHtmlAttributes } from "@privaty/ui";
import type { Handle } from "@sveltejs/kit/hooks";

// Puts the stored theme on the root element before the first byte is sent, so the page never
// flashes the wrong one. `%theme%` is the placeholder in app.html.
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace(
        "%theme%",
        themeHtmlAttributes(parseThemePreference(event.cookies.get(defaultThemeCookie))),
      ),
  });
