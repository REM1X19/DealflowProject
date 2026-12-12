import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = getStore();
  const companies = await store.listCompanies();
  return NextResponse.json({ companies });
}
