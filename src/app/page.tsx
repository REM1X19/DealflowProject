"use client";

import Link from "next/link";
import React from "react";
import { useActingAs } from "@/components/ActingAsContext";

export default function HomePage() {
  const { actingCompany } = useActingAs();

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            Foundation Active · Phase 1
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Turn business connections into workable B2B deals.
          </h1>
          <p className="text-base text-slate-600">
            DealFlow matches what your company <strong>offers</strong> and what it{" "}
            <strong>needs</strong> with deterministic constraint checking, transparent
            explanations, multi-company Deal Rescue, and verified-vs-self-reported trust
            signals.
          </p>
          {actingCompany && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Currently acting as{" "}
              <strong className="text-slate-900">{actingCompany.name}</strong> (
              {actingCompany.city}, {actingCompany.state}) · Roles:{" "}
              <span className="font-medium">{actingCompany.roles.join(", ")}</span>
            </div>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/matches"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Explore Matches
            </Link>
            <Link
              href="/company"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Manage Company Profile
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sharma Foods Demo Story
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Two-Sided Matching",
            body: "Every business can act as buyer, seller, and collaborator simultaneously.",
          },
          {
            title: "Hard Constraints First",
            body: "Region, certification, MOQ, and capacity failures exclude candidates deterministically.",
          },
          {
            title: "DealFlow Rescue & Trust",
            body: "Multi-supplier deal formation with explicit assumptions and verified vs self-reported signals.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-semibold text-slate-900">{card.title}</h2>
            <p className="mt-1.5 text-sm text-slate-600">{card.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
