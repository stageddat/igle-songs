import { NextResponse } from "next/server";
import { listSongNames } from "@/modules/db/songsDb";
import { buildSongIndex } from "@/modules/songs/songIndex";

export async function GET() {
  try {
    return NextResponse.json(buildSongIndex(await listSongNames()));
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("error reading songs db:", error.message);
      return new NextResponse("Internal Server Error", { status: 500 });
    }
    console.error("error reading songs db:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
