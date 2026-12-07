import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { StudentModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse } from '@/lib/server/http'
const allowed = ['bio','skills','softSkills','interests','experience','availability','preferredRole','projects','hackathons','name','college','branch','year']
export async function PATCH(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try {
    const body = await req.json(), patch: Record<string, unknown> = {}
    for (const key of allowed) if (key in body) patch[key] = body[key]
    await connectDB()
    const updated = await StudentModel.findByIdAndUpdate(user._id, { $set: patch }, { new: true, runValidators: true }).select('-passwordHash').lean()
    await ActivityModel.create({ userId: user._id, text: 'You updated your profile', kind: 'profile' })
    return NextResponse.json({ user: updated })
  } catch (error) { console.error('Profile update failed:', error); return errorResponse('Could not update profile.', 500) }
}
