// Public module of `@privaty/ui-layouts`. The specs in specs/layouts say what goes here.
export { default as CenteredPage } from "./centered-page/centered-page.svelte";
export type { CenteredPageClasses, CenteredPageProps } from "./centered-page/types.js";
export type { LayoutIcons, LayoutLabels } from "./config.js";
export { default as Footer } from "./footer/footer.svelte";
export type { FooterClasses, FooterProps } from "./footer/types.js";
export { default as Frame } from "./frame/frame.svelte";
export type { FrameClasses, FrameProps } from "./frame/types.js";
export { default as Header } from "./header/header.svelte";
export type { HeaderClasses, HeaderProps } from "./header/types.js";
export { getNavContext, type NavContext } from "./nav/context.js";
export type { NavMatch } from "./nav/match.js";
export { default as PageHeader } from "./page-header/page-header.svelte";
export type { PageHeaderClasses, PageHeaderProps } from "./page-header/types.js";
export { default as Page } from "./page/page.svelte";
export type { PageClasses, PageProps, PageScroll } from "./page/types.js";
