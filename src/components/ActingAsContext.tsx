"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Company } from "@/lib/domain";

export interface ActingAsCompanySummary {
  id: string;
  name: string;
  city: string;
  state: string;
  roles: Company["roles"];
}

interface ActingAsContextValue {
  companies: ActingAsCompanySummary[];
  actingCompanyId: string;
  actingCompany: ActingAsCompanySummary | null;
  setActingCompanyId: (id: string) => void;
  refreshCompanies: () => Promise<void>;
}

const STORAGE_KEY = "dealflow.actingCompanyId";

const ActingAsContext = createContext<ActingAsContextValue | undefined>(undefined);

export function ActingAsProvider({
  initialCompanies,
  children,
}: {
  initialCompanies: ActingAsCompanySummary[];
  children: React.ReactNode;
}) {
  const [companies, setCompanies] = useState<ActingAsCompanySummary[]>(initialCompanies);
  const [actingCompanyId, setActingCompanyIdState] = useState<string>(
    initialCompanies[0]?.id ?? ""
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && companies.some((c) => c.id === saved)) {
        setActingCompanyIdState(saved);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [companies]);

  const setActingCompanyId = (id: string) => {
    setActingCompanyIdState(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  };

  const refreshCompanies = async () => {
    const res = await fetch("/api/companies", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { companies?: Company[] };
    if (Array.isArray(data.companies)) {
      setCompanies(
        data.companies.map((c) => ({
          id: c.id,
          name: c.name,
          city: c.city,
          state: c.state,
          roles: c.roles,
        }))
      );
    }
  };

  const actingCompany = useMemo(
    () => companies.find((c) => c.id === actingCompanyId) ?? companies[0] ?? null,
    [companies, actingCompanyId]
  );

  const value = useMemo(
    () => ({
      companies,
      actingCompanyId: actingCompany?.id ?? "",
      actingCompany,
      setActingCompanyId,
      refreshCompanies,
    }),
    [companies, actingCompany]
  );

  return (
    <ActingAsContext.Provider value={value}>{children}</ActingAsContext.Provider>
  );
}

export function useActingAs(): ActingAsContextValue {
  const ctx = useContext(ActingAsContext);
  if (!ctx) {
    throw new Error("useActingAs must be used within ActingAsProvider");
  }
  return ctx;
}
