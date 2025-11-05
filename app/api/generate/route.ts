import { NextRequest, NextResponse } from "next/server";
import { generateContent } from "@/lib/generate";
import { ContentSetSchema } from "@/lib/schema";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topicRaw = String(body?.topic ?? "").trim();
    if (!topicRaw || topicRaw.length < 3) {
      return NextResponse.json({ error: "Invalid topic" }, { status: 400 });
    }

    const content = await generateContent({ topic: topicRaw });

    // Final shape check
    const validated = ContentSetSchema.parse(content);
    return NextResponse.json({ content: validated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to generate" }, { status: 500 });
  }
}
