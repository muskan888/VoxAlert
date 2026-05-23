import { NextRequest } from "next/server";
import { runPipeline } from "@/lib/workflow/engine";
import type { PipelineEvent } from "@/lib/workflow/types";

export async function GET(req: NextRequest) {
  const brandName = req.nextUrl.searchParams.get("brand");

  if (!brandName) {
    return new Response("brand param required", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: PipelineEvent) => {
        const data = `data: ${JSON.stringify(event)}\n\n`;
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          // stream closed
        }
      };

      try {
        await runPipeline(brandName, send);
      } catch (err) {
        send({
          type: "error",
          message: `Pipeline error: ${err}`,
          timestamp: Date.now(),
        });
      }

      try {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch {
        // already closed
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
