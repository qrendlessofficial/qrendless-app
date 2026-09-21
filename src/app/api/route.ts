export const dynamic = 'force-static';

import { NextResponse } from "next/server";



export async function GET() {
  return NextResponse.json({
    name: "QREndlessPro API",
    version: "1.0.0",
    description: "Free QR Code Toolkit — Generate, Customize, Scan, Enhance, Decode, and Password Protect QR codes",
    endpoints: {
      "/api/contact": "POST — Submit contact form messages",
      "/api/qr/share": "POST — Create a short share link for QR designs",
    },
  });
}
