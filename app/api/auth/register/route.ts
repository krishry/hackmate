import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { connectDB } from '@/lib/server/db'
import { StudentModel, ActivityModel, SettingsModel } from '@/lib/server/models'
import { createSession } from '@/lib/server/auth'
import { errorResponse } from '@/lib/server/http'
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '')
    const college = String(body.college || '').trim(), branch = String(body.branch || '').trim(), year = String(body.year || '')
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || college.length < 2 || !branch || !year) return errorResponse('Please provide valid registration details. Password must contain at least 8 characters.')
    await connectDB()
    if (await StudentModel.exists({ email })) return errorResponse('An account with this email already exists.', 409)
    const passwordHash = await bcrypt.hash(password, 12)
    const student = await StudentModel.create({ name, email, passwordHash, college, branch, year })
    await Promise.all([ActivityModel.create({ userId: student._id, text: 'You joined HackMate', kind: 'system' }), SettingsModel.create({ userId: student._id })])
    await createSession(String(student._id))
    return NextResponse.json({ user: { id: String(student._id), name, email, college, branch, year } }, { status: 201 })
  } catch (error) { console.error('Registration failed:', error); return errorResponse('Unable to create account right now.', 500) }
}
