import { NextResponse } from 'next/server'
import { getCurrentStudent } from '@/lib/server/auth'
export async function GET() { const user = await getCurrentStudent(); return user ? NextResponse.json({ user }) : NextResponse.json({ user: null }, { status: 401 }) }
