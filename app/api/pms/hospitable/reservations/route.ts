import { NextResponse } from "next/server";
import { hospitablePages } from "@/lib/hospitable-pages";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  const headers = { Authorization: authorization, Accept: "application/json" };
  try {
    let ids = new URL(request.url).searchParams.getAll("properties[]");
    if (!ids.length) {
      const properties = await hospitablePages<{ id: string }>("properties", new URLSearchParams(), headers);
      ids = properties.map(property => property.id);
    }
    if (!ids.length) return NextResponse.json({ data: [], total: 0, complete: true });
    const query = new URLSearchParams({
      start_date: "2025-01-01", end_date: "2026-12-31",
      date_query: "checkin", include: "financials,guest,properties,listings",
    });
    for (const id of ids) query.append("properties[]", id);
    for (const status of ["accepted", "request", "cancelled"]) query.append("status[]", status);
    const data = await hospitablePages("reservations", query, headers);
    return NextResponse.json({ data, total: data.length, complete: true });
  } catch {
    return NextResponse.json({ error: "Hospitable could not return all reservations.", complete: false }, { status: 502 });
  }
}
