import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET() { return NextResponse.json(await prisma.genre.findMany({ orderBy: { name: "asc" } })); }
