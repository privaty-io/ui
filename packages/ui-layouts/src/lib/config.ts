import type { IconSource, UiConfig } from "@privaty/ui";
import type { RecipeOverride } from "@privaty/ui/recipes";
import Menu from "@lucide/svelte/icons/menu";
import PanelLeft from "@lucide/svelte/icons/panel-left";
import type { CenteredPageProps } from "./centered-page/types.js";
import type { FrameProps } from "./frame/types.js";
import type { HeaderProps } from "./header/types.js";
import type { NavItemProps } from "./nav-item/types.js";
import type { NavListProps } from "./nav-list/types.js";
import type { PageProps } from "./page/types.js";
import type { SidebarPageProps } from "./sidebar-page/types.js";
import type { SidebarToggleProps } from "./sidebar-toggle/types.js";
import type {
  centeredPageRecipe,
  footerRecipe,
  frameRecipe,
  headerRecipe,
  listDetailPageRecipe,
  navGroupRecipe,
  navItemRecipe,
  navListRecipe,
  pageHeaderRecipe,
  pageRecipe,
  sidebarPageRecipe,
  sidebarToggleRecipe,
} from "./theme/recipes.js";

/** Every string the layouts write by themselves, group by group. */
export interface LayoutLabels {
  sidebarPage: {
    /** The name of the sidebar's drawer on a small screen. */
    sidebar: string;
  };
  sidebarToggle: {
    collapse: string;
    expand: string;
    /** The name of the toggle where it opens the drawer. */
    open: string;
  };
  pageHeader: {
    /** The name of the back link, where the page gives none that says where it leads. */
    back: string;
  };
  listDetailPage: {
    list: string;
    detail: string;
    back: string;
    empty: string;
  };
}

/** The icons the layouts add to those of core. */
export interface LayoutIcons {
  /** The sidebar toggle on a large screen. */
  sidebar: IconSource;
  /** The sidebar toggle where it opens a drawer. */
  menu: IconSource;
}

// A group of labels and an icon are optional here: core's defaults hold nothing of this
// package's, and a layout reads its own default where the config says nothing.
declare module "@privaty/ui" {
  interface UiLabels {
    sidebarPage?: LayoutLabels["sidebarPage"];
    sidebarToggle?: LayoutLabels["sidebarToggle"];
    pageHeader?: LayoutLabels["pageHeader"];
    listDetailPage?: LayoutLabels["listDetailPage"];
  }
  interface UiIcons {
    sidebar?: IconSource;
    menu?: IconSource;
  }
  interface UiDefaults {
    Frame?: Pick<FrameProps, "mainId" | "skipLink">;
    Header?: Pick<HeaderProps, "themeToggle">;
    NavList?: Pick<NavListProps, "variant" | "size">;
    NavItem?: Pick<NavItemProps, "match">;
    Page?: Pick<PageProps, "scroll">;
    SidebarPage?: Pick<SidebarPageProps, "collapsible" | "side" | "compactBar">;
    SidebarToggle?: Pick<SidebarToggleProps, "showOn" | "variant" | "tone" | "size" | "tooltip">;
    CenteredPage?: Pick<CenteredPageProps, "size">;
  }
  interface UiRecipes {
    frame?: RecipeOverride<typeof frameRecipe>;
    header?: RecipeOverride<typeof headerRecipe>;
    navList?: RecipeOverride<typeof navListRecipe>;
    navItem?: RecipeOverride<typeof navItemRecipe>;
    navGroup?: RecipeOverride<typeof navGroupRecipe>;
    footer?: RecipeOverride<typeof footerRecipe>;
    page?: RecipeOverride<typeof pageRecipe>;
    pageHeader?: RecipeOverride<typeof pageHeaderRecipe>;
    centeredPage?: RecipeOverride<typeof centeredPageRecipe>;
    sidebarPage?: RecipeOverride<typeof sidebarPageRecipe>;
    sidebarToggle?: RecipeOverride<typeof sidebarToggleRecipe>;
    listDetailPage?: RecipeOverride<typeof listDetailPageRecipe>;
  }
}

const labels: LayoutLabels = {
  sidebarPage: { sidebar: "Navigation" },
  sidebarToggle: {
    collapse: "Collapse navigation",
    expand: "Expand navigation",
    open: "Open navigation",
  },
  pageHeader: { back: "Back" },
  listDetailPage: {
    list: "List",
    detail: "Details",
    back: "Back to list",
    empty: "Nothing selected",
  },
};

/**
 * The labels of the layouts under a config: the package's own, with what the config says in
 * their place. Call it where a label is used, so the label follows a change of config.
 */
export function layoutLabels(config: UiConfig): LayoutLabels {
  // A project may set a few of a group: each group is merged key by key.
  const given = config.labels;
  return {
    sidebarPage: { ...labels.sidebarPage, ...given.sidebarPage },
    sidebarToggle: { ...labels.sidebarToggle, ...given.sidebarToggle },
    pageHeader: { ...labels.pageHeader, ...given.pageHeader },
    listDetailPage: { ...labels.listDetailPage, ...given.listDetailPage },
  };
}

/** The icons of the layouts under a config, in the same way. */
export function layoutIcons(config: UiConfig): LayoutIcons {
  const { icons } = config;
  return { sidebar: icons.sidebar ?? PanelLeft, menu: icons.menu ?? Menu };
}
