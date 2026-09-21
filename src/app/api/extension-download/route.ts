export const dynamic = 'force-static';

import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';


export async function GET() {
  try {
    const zipPath = join(process.cwd(), 'chrome-extension', 'qrendless-extension.zip');
    const fileBuffer = readFileSync(zipPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="qrendless-extension.zip"',
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
}
