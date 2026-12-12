import type { Metadata } from "next";
import React from "react";
import { AppShell } from "@/components/AppShell";
import { getStore, getStoreType } from "@/lib/store";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "DealFlow — Intelligent B2B Opportunity Matching",
  description:
    "Explainable two-sided B2B matching, hard-constraint enforcement, DealFlow Rescue, and Trust Passport.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "DealFlow";
  const storeKind = getStoreType();
  const store = getStore();
  const companies = await store.listCompanies();

  const initialCompanies = companies.map((c) => ({
    id: c.id,
    name: c.name,
    city: c.city,
    state: c.state,
    roles: c.roles,
  }));

  return (
    <html lang="en">
      <body>
        <AppShell
          appName={appName}
          storeKind={storeKind}
          initialCompanies={initialCompanies}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
