import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
export async function GET() {
  try { await connectDB(); return NextResponse.json({ status: 'ok', database: 'connected', app: 'HackMate API' }) }
  catch (error) { console.error('Health check failed:', error); return NextResponse.json({ status: 'error', database: 'disconnected' }, { status: 503 }) }
}
