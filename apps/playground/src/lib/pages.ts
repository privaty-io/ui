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
      ["/pagination", "Pagination"],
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
      ["/tabs", "Tabs"],
      ["/collapsible", "Collapsible"],
    ],
  },
  {
    group: "Status",
    items: [
      ["/badge", "Badge"],
      ["/tag", "Tag"],
      ["/kbd", "Kbd"],
      ["/empty-state", "EmptyState"],
      ["/truncate", "Truncate"],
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
      ["/segmented-control", "SegmentedControl"],
      ["/switch", "Switch"],
      ["/select", "Select"],
      ["/multi-select", "MultiSelect"],
      ["/combobox", "Combobox"],
      ["/tags-input", "TagsInput"],
      ["/calendar", "Calendar"],
      ["/date-input", "DateInput"],
      ["/time-input", "TimeInput"],
      ["/time-picker", "TimePicker"],
      ["/date-picker", "DatePicker"],
      ["/date-range-picker", "DateRangePicker"],
      ["/month-picker", "MonthPicker"],
      ["/week-picker", "WeekPicker"],
      ["/field", "Field"],
      ["/fieldset", "Fieldset"],
      ["/form", "Form"],
    ],
  },
  {
    group: "Overlays",
    items: [
      ["/popover", "Popover"],
      ["/menu", "Menu"],
      ["/tooltip", "Tooltip"],
      ["/dialog", "Dialog"],
      ["/confirm-dialog", "ConfirmDialog"],
      ["/drawer", "Drawer"],
      ["/sheet", "Sheet"],
    ],
  },
  {
    group: "Feedback",
    items: [
      ["/spinner", "Spinner"],
      ["/skeleton", "Skeleton"],
      ["/progress", "Progress"],
      ["/alert", "Alert"],
      ["/toast", "Toast"],
      ["/loading-overlay", "LoadingOverlay"],
    ],
  },
  {
    group: "Tables",
    items: [["/table", "Table"]],
  },
  {
    group: "Query",
    items: [
      ["/query", "Query state"],
      ["/filter-bar", "FilterBar"],
    ],
  },
  {
    // Pages of their own, outside the playground's frame: a layout is the whole screen.
    group: "Layouts",
    items: [
      ["/layouts", "Frame, Header, Footer"],
      ["/layouts/document", "Page that scrolls"],
      ["/layouts/dashboard", "Page without a tile"],
      ["/layouts/order", "PageHeader"],
      ["/layouts/navigation", "NavList, NavItem, NavGroup"],
      ["/layouts/sidebar", "SidebarPage, SidebarToggle"],
      ["/layouts/sidebar/orders", "ListDetailPage by routes"],
      ["/layouts/aside", "Sidebar on the right"],
      ["/layouts/list-detail", "ListDetailPage by state"],
      ["/layouts/bars", "Bars in a narrow box"],
      ["/layouts/sign-in", "CenteredPage"],
    ],
  },
  {
    // Not components: pages for what can only be looked at on a device.
    group: "Checks",
    items: [
      ["/keyboard", "On-screen keyboard"],
      ["/remote-form", "Remote form"],
    ],
  },
];
