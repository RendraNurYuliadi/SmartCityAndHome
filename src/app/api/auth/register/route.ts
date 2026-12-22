import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    { error: "Pendaftaran akun ditutup. Hubungi admin di 081292731092." },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
