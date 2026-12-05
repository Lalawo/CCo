import type { WebsiteMenu } from "@workspace/api-client-react";
import type { PublicMenuItem, PublicMenuGroup } from "./public-navigation";

export type WebsiteNavigationGroup = PublicMenuGroup & { href?: string; feature?: PublicMenuItem["feature"] };
export function websiteNavigation(menus: WebsiteMenu[]): WebsiteNavigationGroup[] {
  const children = (parentId: string): PublicMenuItem[] => menus
    .filter(menu => menu.parentId === parentId && menu.visible)
    .map(menu => {
      const nested = children(menu.id);
      return { id: menu.id, label: menu.label, href: menu.href ?? undefined,
        feature: menu.feature ?? undefined, ...(nested.length ? { children: nested } : {}) };
    });
  return menus.filter(menu => menu.parentId === null && menu.visible)
    .map(menu => ({ id: menu.id, label: menu.label, href: menu.href ?? undefined,
      feature: menu.feature ?? undefined, items: children(menu.id) }));
}