import { NextRequest, NextResponse } from "next/server";

const activePipelines = new Map<string, { brandName: string; startedAt: number }>();

export async function POST(req: NextRequest) {
  const body = await req.json();
  const brandName = body.brandName?.trim();

  if (!brandName) {
    return NextResponse.json({ error: "brandName is required" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  activePipelines.set(id, { brandName, startedAt: Date.now() });

  return NextResponse.json({ id, brandName });
}
