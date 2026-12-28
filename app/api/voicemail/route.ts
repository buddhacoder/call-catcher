import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  const filePath = path.join(process.cwd(), 'public', 'dr-rey-voicemail.wav');
  
  try {
    const fileBuffer = fs.readFileSync(filePath);
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'public, max-age=31536000',
        'Accept-Ranges': 'bytes'
      },
    });
  } catch (error) {
    console.error("Audio Read Error:", error);
    return NextResponse.json({ error: 'Audio file not found' }, { status: 404 });
  }
}
