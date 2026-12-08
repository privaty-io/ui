import { defaultUiConfig, mergeUiConfig, replace, type PartialUiConfig } from "@privaty/ui";
import { describe, expect, expectTypeOf, it } from "vitest";
import { layoutIcons, layoutLabels, type LayoutLabels } from "./config.js";

describe("the labels of the layouts", () => {
  it("are the package's own where the config says nothing", () => {
    expect(layoutLabels(defaultUiConfig)).toEqual({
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
    });
  });

  it("take a few of a group from the config and keep the rest", () => {
    const config = mergeUiConfig(defaultUiConfig, {
      labels: { sidebarToggle: { open: "Åbn navigation" }, pageHeader: { back: "Tilbage" } },
    });
    const labels = layoutLabels(config);
    expect(labels.sidebarToggle).toEqual({
      collapse: "Collapse navigation",
      expand: "Expand navigation",
      open: "Åbn navigation",
    });
    expect(labels.pageHeader.back).toBe("Tilbage");
  });
});

describe("the config of the layouts", () => {
  it("types the package's labels, recipes and default props in the one config", () => {
    expectTypeOf<NonNullable<PartialUiConfig["labels"]>["pageHeader"]>().toEqualTypeOf<
      Partial<LayoutLabels["pageHeader"]> | undefined
    >();
    const config = {
      defaults: {
        Frame: { mainId: "content", skipLink: false },
        Header: { themeToggle: true },
        Page: { scroll: "page" },
        CenteredPage: { size: "lg" },
        NavList: { variant: "underline", size: "sm" },
        NavItem: { match: "exact" },
        SidebarPage: { side: "right", collapsible: false, compactBar: false },
        SidebarToggle: { showOn: "compact", variant: "secondary", size: "sm" },
      },
      recipes: {
        header: { parts: { title: replace("font-ui-medium") } },
        navItem: { parts: { link: "italic" } },
        centeredPage: { sizes: { xl: "[--centered-page-width:40rem]" } },
        sidebarPage: { parts: { main: "p-0" }, sides: { right: "flex-row" } },
        sidebarToggle: { parts: { compact: "size-5" } },
        listDetailPage: { parts: { empty: "italic" } },
      },
    } satisfies PartialUiConfig;
    const merged = mergeUiConfig(defaultUiConfig, config);
    expect([merged.defaults.Frame?.mainId, merged.defaults.Page?.scroll]).toEqual([
      "content",
      "page",
    ]);
  });
});

describe("the icons of the layouts", () => {
  it("are the package's own, and the config's where it names one", () => {
    const own = layoutIcons(defaultUiConfig);
    expect(Object.keys(own)).toEqual(["sidebar", "menu"]);
    const config = mergeUiConfig(defaultUiConfig, { icons: { menu: own.sidebar } });
    expect(layoutIcons(config).menu).toBe(own.sidebar);
    expect(layoutIcons(config).sidebar).toBe(own.sidebar);
  });
});
