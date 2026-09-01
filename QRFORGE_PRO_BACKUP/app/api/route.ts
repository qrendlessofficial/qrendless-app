import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    name: "QRForge PRO API",
    version: "1.0.0",
    description: "Free QR Code Toolkit — Generate, Customize, Scan, Enhance, Decode, and Password Protect QR codes",
    endpoints: {
      "/api/scan": "POST — Decode QR codes from uploaded images",
    },
  });
}
