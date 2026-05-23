import { NextResponse } from "next/server";
import { fetchGmailComplaints, generateDemoGmailComplaints } from "@/lib/connectors/gmail";
import { analyzeComplaints } from "@/lib/agent/analyze";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { access_token?: string; demo?: boolean };

    let complaints;

    if (body.demo) {
      complaints = generateDemoGmailComplaints();
    } else if (body.access_token) {
      complaints = await fetchGmailComplaints(body.access_token);
    } else {
      return NextResponse.json(
        { error: "Provide access_token or set demo: true" },
        { status: 400 },
      );
    }

    if (complaints.length === 0) {
      return NextResponse.json({ ok: true, count: 0, complaints: [], meta: {} });
    }

    const analyzed = await analyzeComplaints(complaints);

    return NextResponse.json({
      ok: true,
      count: analyzed.length,
      complaints: analyzed,
      meta: {
        source: body.demo ? "demo" : "gmail",
        fetched: complaints.length,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: `${err}` }, { status: 500 });
  }
}
