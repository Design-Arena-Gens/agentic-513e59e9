import { NextRequest, NextResponse } from "next/server";
import { ContentSetSchema } from "@/lib/schema";
import { validateContent } from "@/lib/validate";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const content = ContentSetSchema.parse(body?.content);
    const result = validateContent(content);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ ok: false, notes: [e.message || "Validation failed"] }, { status: 400 });
  }
}
