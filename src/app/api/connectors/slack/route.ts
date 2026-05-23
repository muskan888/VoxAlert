import { NextResponse } from "next/server";
import { fetchSlackComplaints, generateDemoSlackComplaints } from "@/lib/connectors/slack";
import { analyzeComplaints } from "@/lib/agent/analyze";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      bot_token?: string;
      channel_id?: string;
      demo?: boolean;
    };

    let complaints;

    if (body.demo) {
      complaints = generateDemoSlackComplaints();
    } else if (body.bot_token && body.channel_id) {
      complaints = await fetchSlackComplaints(body.bot_token, body.channel_id);
    } else {
      return NextResponse.json(
        { error: "Provide bot_token + channel_id, or set demo: true" },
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
        source: body.demo ? "demo" : "slack",
        fetched: complaints.length,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: `${err}` }, { status: 500 });
  }
}
