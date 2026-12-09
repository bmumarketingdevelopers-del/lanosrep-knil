import { NextResponse } from "next/server";
import { deleteAdminSession, isSameOrigin } from "@/lib/auth";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  await deleteAdminSession();
  return NextResponse.json({ ok: true });
}
