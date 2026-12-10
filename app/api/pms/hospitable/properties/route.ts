import { NextResponse } from "next/server";
import { hospitablePages } from "@/lib/hospitable-pages";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  try {
    const data = await hospitablePages("properties", new URLSearchParams(), { Authorization: authorization });
    return NextResponse.json({ data, total: data.length, complete: true });
  } catch {
    return NextResponse.json({ error: "Hospitable could not return all properties.", complete: false }, { status: 502 });
  }
}
