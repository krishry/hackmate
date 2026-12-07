import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { connectDB } from '@/lib/server/db'
import { StudentModel } from '@/lib/server/models'
import { createSession } from '@/lib/server/auth'
import { errorResponse } from '@/lib/server/http'
export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    await connectDB()
    const student = await StudentModel.findOne({ email: String(email || '').trim().toLowerCase() }).select('+passwordHash')
    if (!student || !(await bcrypt.compare(String(password || ''), student.passwordHash))) return errorResponse('Invalid email or password.', 401)
    await createSession(String(student._id))
    return NextResponse.json({ user: { id: String(student._id), name: student.name, email: student.email, college: student.college, branch: student.branch, year: student.year } })
  } catch (error) { console.error('Login failed:', error); return errorResponse('Unable to log in right now.', 500) }
}
