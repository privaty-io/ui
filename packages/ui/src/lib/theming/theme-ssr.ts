import { withThemeDefaults } from "./theme.svelte.js";
import type { ThemeOptions, ThemePreference } from "./types.js";

// The two ways a page is in the right theme at first paint. Use either or both.
//
// On the server: put a placeholder on the root element in app.html,
//
//     <html lang="en" %theme%>
//
// and fill it in a server hook from the cookie:
//
//     export const handle: Handle = ({ event, resolve }) =>
//       resolve(event, {
//         transformPageChunk: ({ html }) =>
//           html.replace(
//             "%theme%",
//             themeHtmlAttributes(parseThemePreference(event.cookies.get(defaultThemeCookie))),
//           ),
//       });
//
// Before first paint in the browser: `ThemeProvider` puts the script below in the document head
// by itself. That covers prerendered and static pages. Under a strict content security policy
// turn that off (`headScript={false}`) and place the script by hand with a nonce:
//
//     <script nonce="%sveltekit.nonce%">…themeInitScript()…</script>

function attribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

/**
 * The attributes a server puts on the root element for a preference. With `system` the theme
 * itself is left out: the stylesheet follows the operating system until the browser decides.
 */
export function themeHtmlAttributes(preference: ThemePreference): string {
  return preference === "system"
    ? 'data-theme-preference="system"'
    : `data-theme="${attribute(preference)}" data-theme-preference="${attribute(preference)}"`;
}

// "<" as a JavaScript escape, so that no value can close the script element it is written in.
const escapedLessThan = `${String.fromCodePoint(92)}u003c`;

/** A JavaScript literal that is safe inside a script element. */
function literal(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", escapedLessThan);
}

/**
 * Source of the script that sets the theme attributes before first paint, without the script
 * tags. It reads the cookie, resolves `system`, and does nothing when the server already set the
 * theme. Give it the same options as `ThemeProvider`.
 */
export function themeInitScript(options?: ThemeOptions): string {
  const { themes, systemLight, systemDark, cookie } = withThemeDefaults(options);
  return (
    `(function(){var root=document.documentElement;` +
    `if(!root.dataset.theme){` +
    `var prefix=${literal(`${cookie}=`)},preference="system",` +
    `rows=document.cookie.split("; ");` +
    `for(var i=0;i<rows.length;i++){if(rows[i].indexOf(prefix)===0){` +
    `try{preference=decodeURIComponent(rows[i].slice(prefix.length))}catch(e){}}}` +
    `if(${literal(themes)}.indexOf(preference)<0)preference="system";` +
    `root.dataset.theme=preference==="system"` +
    `?(window.matchMedia("(prefers-color-scheme: dark)").matches?${literal(systemDark)}:${literal(systemLight)})` +
    `:preference;` +
    `root.dataset.themePreference=preference}` +
    `if(document.currentScript)document.currentScript.remove()})();`
  );
}
