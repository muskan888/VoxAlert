import { NextResponse } from "next/server";
import { getAllActions } from "@/lib/clickhouse/actions";

export async function GET() {
  try {
    const actions = await getAllActions(100);
    return NextResponse.json({ actions });
  } catch (err) {
    return NextResponse.json(
      { actions: [], error: `${err}` },
      { status: 500 },
    );
  }
}
