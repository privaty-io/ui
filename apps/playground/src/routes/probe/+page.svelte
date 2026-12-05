<script lang="ts">
  // A try for the screen reader checks, and no page of the playground: a few ways to write the
  // same control, to hear which of them a reader gets wrong. The markup is a string so that
  // the white space in it is exactly what is written.
  const combo = (probe: string, inside: string, more = ""): string =>
    `<p><button type="button" data-probe="${probe}" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-label="Fruit ${probe}" ${more}>${inside}</button></p>`;
  const clip = "display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  const hidden =
    "display:block;position:absolute;overflow:hidden;clip-path:inset(50%);width:1px;height:1px";
  const combos = [
    combo("c1", "Banana"),
    combo("c2", "<span>Banana</span>"),
    combo("c3", " <span>Banana</span> "),
    combo("c4", `<span style="display:block">Banana</span>`),
    combo("c5", `<span style="display:flex"><span style="${clip}">Banana</span></span>`),
    combo("c6", ` <span style="display:flex"><span style="${clip}">Banana</span> </span> `),
    combo("c7", ` <span style="${hidden}">Banana</span> `),
    combo("c8", " <span>Banana</span> ", `style="display:flex"`),
    combo("c9", "Banana", `aria-describedby="probe-note"`),
    `<p><span tabindex="0" data-probe="c10" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-label="Fruit c10">Banana</span></p>`,
    combo("c11", `<span aria-hidden="true">Banana</span>`, `aria-valuetext="Banana"`),
  ].join("");

  const radio = (group: string, index: number, more: string): string =>
    `<label><input type="radio" data-probe="${group}${index === 1 ? "" : `-${String(index)}`}" ${more} ${index === 1 ? "checked" : ""}> ${group} choice ${String(index)}</label> `;
  const group = (name: string, more: (index: number) => string): string =>
    `<p role="radiogroup" aria-label="Group ${name}">${[1, 2, 3].map((index) => radio(name, index, more(index))).join("")}</p>`;
  const radios = [
    group("r1", () => `name="probe-r1"`),
    group(
      "r2",
      (index) =>
        `name="probe-r2-${String(index)}" form="" role="radio" aria-posinset="${String(index)}" aria-setsize="3"`,
    ),
    group("r3", (index) => `form="" aria-posinset="${String(index)}" aria-setsize="3"`),
  ].join("");
</script>

<p id="probe-note">A note</p>
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html combos}
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html radios}
