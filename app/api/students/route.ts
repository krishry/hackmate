import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { StudentModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse } from '@/lib/server/http'
export async function GET(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try { await connectDB(); const q = req.nextUrl.searchParams.get('q') || ''; const filter: Record<string, unknown> = { _id: { $ne: user._id } }; if (q) filter.$or = [{ name: { $regex: q, $options: 'i' } }, { college: { $regex: q, $options: 'i' } }]; const students = await StudentModel.find(filter).select('-passwordHash -email').limit(100).sort({ createdAt: -1 }).lean(); return NextResponse.json({ students }) }
  catch (error) { console.error('List students failed:', error); return errorResponse('Could not load students.', 500) }
}
