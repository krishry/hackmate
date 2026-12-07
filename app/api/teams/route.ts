import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { TeamModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse } from '@/lib/server/http'

export async function GET(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try {
    await connectDB()
    const search = req.nextUrl.searchParams.get('search') || ''
    const filter: Record<string, unknown> = { visibility: 'public' }
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { description: { $regex: search, $options: 'i' } }, { requiredSkills: { $in: [new RegExp(search, 'i')] } }]
    const teams = await TeamModel.find(filter).populate('leaderId', 'name email college').populate('members.studentId', 'name email college branch year skills').sort({ createdAt: -1 }).lean()
    return NextResponse.json({ teams })
  } catch (error) { console.error('List teams failed:', error); return errorResponse('Could not load teams.', 500) }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try {
    const body = await req.json()
    const name = String(body.name || '').trim(), maxSize = Number(body.maxSize)
    if (name.length < 2 || !Number.isInteger(maxSize) || maxSize < 2 || maxSize > 20) return errorResponse('Team name and a team size between 2 and 20 are required.')
    await connectDB()
    const team = await TeamModel.create({ name, competitionId: String(body.competitionId || ''), projectIdea: String(body.projectIdea || ''), description: String(body.description || ''), leaderId: user._id, members: [{ studentId: user._id, role: body.leaderRole ? `Team Leader · ${String(body.leaderRole)}` : 'Team Leader' }], maxSize, requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills.map(String) : [], openRoles: Array.isArray(body.openRoles) ? body.openRoles.map(String) : [], deadline: String(body.deadline || ''), visibility: body.visibility === 'private' ? 'private' : 'public' })
    await ActivityModel.create({ userId: user._id, text: `You created the team ${name}`, kind: 'team' })
    return NextResponse.json({ team }, { status: 201 })
  } catch (error) { console.error('Create team failed:', error); return errorResponse('Could not create team.', 500) }
}
