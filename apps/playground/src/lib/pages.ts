// The playground's pages, in the order the navigation lists them.
export const pages: readonly { group: string; items: readonly (readonly [string, string])[] }[] = [
  {
    group: "Foundations",
    items: [
      ["/tokens", "Tokens"],
      ["/foundations", "Foundations"],
      ["/theme-toggle", "ThemeToggle"],
      ["/skip-link", "SkipLink"],
    ],
  },
  {
    group: "Actions",
    items: [
      ["/button", "Button"],
      ["/icon-button", "IconButton"],
      ["/link", "Link"],
      ["/toggle-button", "ToggleButton"],
    ],
  },
  {
    group: "Surfaces",
    items: [
      ["/canvas", "Canvas"],
      ["/tile", "Tile"],
      ["/tile-header", "TileHeader"],
      ["/divider", "Divider"],
      ["/scroll-area", "ScrollArea"],
    ],
  },
  {
    group: "Status",
    items: [
      ["/badge", "Badge"],
      ["/tag", "Tag"],
      ["/kbd", "Kbd"],
      ["/empty-state", "EmptyState"],
    ],
  },
  {
    group: "Forms",
    items: [
      ["/text-input", "TextInput"],
      ["/textarea", "Textarea"],
      ["/password-input", "PasswordInput"],
      ["/search-input", "SearchInput"],
      ["/number-input", "NumberInput"],
      ["/checkbox", "Checkbox"],
      ["/checkbox-group", "CheckboxGroup"],
      ["/radio-group", "RadioGroup"],
      ["/switch", "Switch"],
      ["/field", "Field"],
      ["/fieldset", "Fieldset"],
    ],
  },
  {
    group: "Feedback",
    items: [
      ["/spinner", "Spinner"],
      ["/skeleton", "Skeleton"],
      ["/progress", "Progress"],
      ["/alert", "Alert"],
    ],
  },
];
