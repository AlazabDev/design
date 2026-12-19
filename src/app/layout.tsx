import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import { getSession } from "@/lib/aps/auth";
import { configProblems } from "@/lib/env";
import { StorageWarning } from "@/components/StorageWarning";
import { PrimaryNav } from "@/components/PrimaryNav";
import { HeaderSearch } from "@/components/HeaderSearch";
import { HeaderSavedMenu } from "@/components/HeaderSavedMenu";
import { ProvenanceBadge } from "@/components/ProvenanceBadge";
import { portfolioSource } from "@/lib/governance";
import { listTables } from "@/lib/dataset";
import { listSavedViews, listWatchItems, savedViewsOwner } from "@/lib/savedViews";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "ALAZAB Design Platform",
  description: "ALAZAB engineering portfolio, project governance and Autodesk Forma collaboration",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const problems = configProblems();
  const session = problems.length === 0 ? await getSession() : null;
  const source = session ? portfolioSource() : null;
  const tables = session ? listTables() : [];
  const latestZipImport = tables.length ? Math.max(...tables.map((table) => table.uploadedAt)) : null;
  const savedOwner = session ? savedViewsOwner(session) : null;
  const savedSummary = {
    hasOwner: Boolean(savedOwner),
    views: savedOwner ? listSavedViews(savedOwner).slice(0, 4) : [],
    watched: savedOwner ? listWatchItems(savedOwner).slice(0, 4) : [],
  };

  return (
    <html lang="en">
      <body className="antialiased">
        <a href="#main-content" className="design-skip">Skip to content</a>
        <div className={session ? "design-shell" : "design-shell design-guest"}>
          <aside className="design-sidebar">
            <Link href="/" className="design-brand" aria-label="ALAZAB Design Platform home">
              <Image src="/alazab-mark.png" alt="ALAZAB" width={600} height={200} priority className="design-logo" />
              <span>Design Platform</span>
            </Link>
            {session && <PrimaryNav isHubAdmin={session.hubRole === "hub_admin"} />}
            {session && <div className="design-sidebar-footer">
              <Image src="/autodesk-logo.png" alt="" width={1619} height={1109} className="h-5 w-auto" />
              <span>Autodesk Forma</span>
            </div>}
          </aside>
          <div className="design-workspace">
            <header className="design-topbar">
              <div className="design-workspace-label">{session ? "Design workspace" : "Engineering & project collaboration"}</div>
              {session && <div className="design-account">
                <HeaderSearch />
                <HeaderSavedMenu initial={savedSummary} />
                <div className="design-identity">
                  <span className="design-avatar" aria-hidden="true">{(session.userName || session.userEmail || "A").trim().charAt(0).toUpperCase() || "A"}</span>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold" title={session.userName || session.userEmail || "Signed in"}>{session.userName || session.userEmail || "Signed in"}</span>
                    <span className="block text-[11px] text-adsk-lightgray">{session.hubRole === "hub_admin" ? "Hub Admin" : "Executive Overview"}</span>
                  </div>
                </div>
                <form action={signOut}>
                  <button type="submit" className="design-signout">Sign out</button>
                </form>
              </div>}
            </header>
            {session && <div role="note" aria-label="Data source status" className="design-sources">
              <span className="font-semibold text-adsk-gray">Data sources</span>
              {source?.projectSyncedAt ? <ProvenanceBadge source="project-sync" asOf={source.projectSyncedAt} />
                : <span className="design-source-missing">Projects · not synced</span>}
              {source?.activityIngestedAt ? <ProvenanceBadge source="activity-ingest" asOf={source.activityIngestedAt} />
                : <span className="design-source-missing">Activity · not ingested</span>}
              {latestZipImport ? <ProvenanceBadge source="user-zip" asOf={latestZipImport} />
                : <span className="design-source-missing">User ZIP · not loaded</span>}
            </div>}
            <StorageWarning />
            <main id="main-content" tabIndex={-1} className="design-main">{children}</main>
            <footer className="design-footer">
              <span>ALAZAB Design Platform</span>
              <span>Autodesk and Forma are registered trademarks of Autodesk, Inc.</span>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
