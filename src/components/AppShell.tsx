"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import type { StoreKind } from "@/lib/store/types";
import {
  ActingAsProvider,
  useActingAs,
  type ActingAsCompanySummary,
} from "./ActingAsContext";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/company", label: "Company" },
  { href: "/matches", label: "Matches" },
  { href: "/deals", label: "Deals" },
  { href: "/metrics", label: "Metrics" },
  { href: "/demo", label: "Demo" },
] as const;

function HeaderBar({ appName }: { appName: string }) {
  const pathname = usePathname();
  const { companies, actingCompanyId, actingCompany, setActingCompanyId } =
    useActingAs();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              DF
            </span>
            <span className="text-lg tracking-tight">{appName}</span>
          </Link>

          <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="acting-as-select"
            className="text-xs font-medium uppercase tracking-wide text-slate-500"
          >
            Acting as
          </label>
          <select
            id="acting-as-select"
            value={actingCompanyId}
            onChange={(e) => setActingCompanyId(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none"
          >
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name} ({company.city})
              </option>
            ))}
          </select>
          {actingCompany && (
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 md:inline-block">
              {actingCompany.roles.join(" · ")}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

export function AppShell({
  appName,
  storeKind,
  initialCompanies,
  children,
}: {
  appName: string;
  storeKind: StoreKind;
  initialCompanies: ActingAsCompanySummary[];
  children: React.ReactNode;
}) {
  return (
    <ActingAsProvider initialCompanies={initialCompanies}>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {storeKind === "memory" && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900"
          >
            Demo mode, data resets on restart.
          </div>
        )}
        <HeaderBar appName={appName} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          {appName} — Explainable B2B Opportunity Matching · Fictional seed data only
        </footer>
      </div>
    </ActingAsProvider>
  );
}
