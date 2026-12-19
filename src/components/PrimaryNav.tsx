"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type NavItem = { href: string; label: string; adminOnly?: boolean };
type NavGroup = { label: string; items: NavItem[]; adminOnly?: boolean };

const GROUPS: NavGroup[] = [
  { label: "Projects", items: [
    { href: "/projects", label: "Project inventory" },
    { href: "/lifecycle", label: "Lifecycle review" },
    { href: "/closeout", label: "Closeout readiness" },
  ] },
  { label: "People & Access", items: [
    { href: "/people", label: "People directory" },
    { href: "/people?view=matrix", label: "Access matrix" },
    { href: "/permissions", label: "Folder permissions" },
    { href: "/offboarding", label: "Offboarding", adminOnly: true },
  ] },
  { label: "Insights", items: [
    { href: "/activity", label: "Activity explorer" },
    { href: "/governance", label: "Governance review" },
    { href: "/tools", label: "Tool dashboards" },
  ] },
  { label: "Data", items: [
    { href: "/extracts", label: "Extracts & schedules" },
    { href: "/data-health", label: "Data health" },
    { href: "/integrations", label: "Integration health" },
  ] },
  { label: "Admin", adminOnly: true, items: [
    { href: "/manage", label: "Bulk management" },
    { href: "/recipes", label: "Provisioning recipes" },
    { href: "/manage/audit", label: "Administrative audit" },
    { href: "/closeout/profiles", label: "Turnover profiles" },
  ] },
];

function matches(pathname: string, href: string, view: string): boolean {
  const [path, query] = href.split("?");
  if (path === "/people" && pathname === path) {
    return (new URLSearchParams(query ?? "").get("view") ?? "directory") === view;
  }
  if (path === "/people" && query) return false;
  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`));
}

export function PrimaryNav({ isHubAdmin }: { isHubAdmin: boolean }) {
  return (
    <Suspense fallback={<nav aria-label="Primary navigation" className="design-nav"><Link href="/">Overview</Link></nav>}>
      <PrimaryNavInner isHubAdmin={isHubAdmin} />
    </Suspense>
  );
}

function PrimaryNavInner({ isHubAdmin }: { isHubAdmin: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "matrix" ? "matrix" : "directory";
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setExpanded(false); }, [pathname, view]);
  const groups = GROUPS.filter(group => !group.adminOnly || isHubAdmin)
    .map(group => ({ ...group, items: group.items.filter(item => !item.adminOnly || isHubAdmin) }));
  const activeHref = groups.flatMap(group => group.items)
    .filter(item => matches(pathname, item.href, view) && !(item.href === "/closeout" && pathname.startsWith("/closeout/profiles")))
    .sort((a, b) => b.href.split("?")[0].length - a.href.split("?")[0].length)[0]?.href;

  return (
    <div className="design-nav-wrap">
      <button className="design-nav-toggle" type="button" aria-controls="workspace-navigation"
        aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        <span>Workspace navigation</span><span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <nav id="workspace-navigation" aria-label="Primary navigation" className="design-nav" data-expanded={expanded}
        onKeyDown={event => { if (event.key === "Escape") setExpanded(false); }}>
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}
          className="design-nav-link" onClick={() => setExpanded(false)}>Overview</Link>
        {groups.map(group => (
          <div key={group.label} className="design-nav-group">
            <h2 className="design-nav-heading">{group.label}</h2>
            {group.items.map(item => (
              <Link key={item.href} href={item.href}
                aria-current={activeHref === item.href ? "page" : undefined}
                className="design-nav-link" onClick={() => setExpanded(false)}>{item.label}</Link>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
