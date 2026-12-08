import { NextResponse } from "next/server";
import { facebookEnabled } from "@/lib/facebook";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ facebook: facebookEnabled() }); }
