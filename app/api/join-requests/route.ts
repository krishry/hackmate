import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { JoinRequestModel, TeamModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse, idIsValid } from '@/lib/server/http'
export async function GET() {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try { await connectDB(); const requests = await JoinRequestModel.find({ studentId: user._id }).populate('teamId').populate('studentId', 'name email').sort({ createdAt: -1 }).lean(); const received = await JoinRequestModel.find({ status: 'pending' }).populate({ path: 'teamId', match: { leaderId: user._id } }).populate('studentId', 'name email college branch year skills').sort({ createdAt: -1 }).lean(); return NextResponse.json({ requests, received: received.filter((r: any) => r.teamId) }) }
  catch (error) { console.error('List join requests failed:', error); return errorResponse('Could not load join requests.', 500) }
}
export async function POST(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try {
    const body = await req.json(), teamId = String(body.teamId || ''), role = String(body.role || '').trim()
    if (!idIsValid(teamId) || !role) return errorResponse('Team and role are required.')
    await connectDB(); const team = await TeamModel.findById(teamId); if (!team || team.visibility !== 'public') return errorResponse('Team not found.', 404)
    if (team.members.some((m: any) => String(m.studentId) === String(user._id))) return errorResponse('You are already a member of this team.')
    if (team.members.length >= team.maxSize) return errorResponse('This team is already full.')
    if (await JoinRequestModel.exists({ teamId, studentId: user._id, status: 'pending' })) return errorResponse('You already have a pending request for this team.')
    const request = await JoinRequestModel.create({ teamId, studentId: user._id, role, message: String(body.message || '') })
    await ActivityModel.create({ userId: user._id, text: `You requested to join ${team.name}`, kind: 'request' })
    return NextResponse.json({ request }, { status: 201 })
  } catch (error) { console.error('Create join request failed:', error); return errorResponse('Could not send join request.', 500) }
}
