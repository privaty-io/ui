import {
  defaultThemeCookie,
  parseThemePreference,
  themeHtmlAttributes,
  themeInitScript,
} from "@privaty/ui";
import type { Handle } from "@sveltejs/kit/hooks";

// The script element app.html holds for the theme, with the nonce of the request on it.
const placed = /<script nonce="[^"]*">\s*%theme\.script%\s*<\/script>\n?/u;

// Puts the stored theme on the root element before the first byte is sent, so the page never
// flashes the wrong one. `%theme%` is the placeholder in app.html.
//
// Under a content security policy `ThemeProvider` writes no script of its own
// (`headScript={false}` in the layout), and the one in app.html is filled in here. Without a
// policy that element is taken out.
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) => {
      const themed = html.replace(
        "%theme%",
        themeHtmlAttributes(parseThemePreference(event.cookies.get(defaultThemeCookie))),
      );
      return PLAYGROUND_CSP === ""
        ? themed.replace(placed, "")
        : themed.replace("%theme.script%", themeInitScript());
    },
  });
