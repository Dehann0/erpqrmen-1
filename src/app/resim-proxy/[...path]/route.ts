import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const filePath = path ? path.join("/") : "";

  if (!filePath) {
    return new NextResponse("Dosya yolu eksik", { status: 400 });
  }

  const targetUrl = `https://qpinyoszwdtcaxxbdnmm.supabase.co/storage/v1/object/public/${filePath}`;

  try {
    const upstreamRes = await fetch(targetUrl);

    if (!upstreamRes.ok) {
      return new NextResponse(null, { status: upstreamRes.status });
    }

    const imageBuffer = await upstreamRes.arrayBuffer();
    const contentType = upstreamRes.headers.get("content-type") || "image/jpeg";

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "CDN-Cache-Control": "public, s-maxage=31536000, immutable",
        "Vercel-CDN-Cache-Control": "public, s-maxage=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Görsel yüklenemedi", { status: 500 });
  }
}