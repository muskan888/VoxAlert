import { NextResponse } from "next/server";
import { parseCsvText } from "@/lib/connectors/csv";
import { analyzeComplaints } from "@/lib/agent/analyze";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No CSV file provided" }, { status: 400 });
    }

    const csvText = await file.text();
    const complaints = parseCsvText(csvText);

    if (complaints.length === 0) {
      return NextResponse.json({ error: "No valid complaints found in CSV" }, { status: 400 });
    }

    const analyzed = await analyzeComplaints(complaints);

    return NextResponse.json({
      ok: true,
      count: analyzed.length,
      complaints: analyzed,
      meta: {
        filename: file.name,
        size: file.size,
        channels: [...new Set(complaints.map((c) => c.channel))].join(", "),
      },
    });
  } catch (err) {
    return NextResponse.json({ error: `${err}` }, { status: 500 });
  }
}
