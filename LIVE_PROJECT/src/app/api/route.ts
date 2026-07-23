import { NextResponse } from "next/server";

export const runtime = 'edge';

export async function GET() {
  return NextResponse.json({
    name: "QREndlessPro API",
    version: "1.0.0",
    description: "Free QR Code Toolkit — Generate, Customize, Scan, Enhance, Decode, and Password Protect QR codes",
    endpoints: {
      "/api/scan": "POST — Decode QR codes from uploaded images",
      "/api/contact": "POST — Submit contact form messages",
      "/api/qr/share": "POST — Create a short share link for QR designs",
    },
  });
}
