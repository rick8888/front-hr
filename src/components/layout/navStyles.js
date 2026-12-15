/**
 * Classes partagées des liens de la sidebar (fond navy).
 * Utilisées par Sidebar, SelfServiceNavSection et TenantSidebarNav.
 */
const BASE =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 h-8 text-[13px] font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60";

export function navLinkClass(active) {
  return [
    BASE,
    active
      ? "bg-white/[0.09] text-white"
      : "text-slate-300/90 hover:bg-white/[0.05] hover:text-white",
  ];
}

/** Parent d'un sous-menu : mis en évidence (texte) quand une page enfant est active. */
export function navParentClass(containsActive) {
  return [
    BASE,
    containsActive ? "text-white" : "text-slate-300/90 hover:bg-white/[0.05] hover:text-white",
  ];
}

export function navSubLinkClass(active) {
  return [
    "relative flex h-7 items-center rounded-md pl-3 pr-2 text-[13px] transition-colors",
    active
      ? "bg-white/[0.09] font-medium text-white"
      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
  ];
}

export const NAV_ICON_CLASS = "h-4 w-4 shrink-0";
export const NAV_SUB_LIST_CLASS = "ml-[1.15rem] mt-0.5 mb-1 flex flex-col gap-px border-l border-white/10 pl-2";
export const NAV_GROUP_LABEL_CLASS =
  "px-2.5 pb-1 pt-1 text-2xs font-semibold uppercase tracking-wider text-slate-500";
