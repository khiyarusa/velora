import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "up", app: "AZIN" });
  } catch {
    return NextResponse.json({ status: "degraded", database: "down", app: "AZIN" }, { status: 503 });
  }
}
