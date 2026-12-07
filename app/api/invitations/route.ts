import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { InvitationModel, TeamModel, StudentModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse, idIsValid } from '@/lib/server/http'
export async function GET() {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try { await connectDB(); const invitations = await InvitationModel.find({ $or: [{ toId: user._id }, { fromId: user._id }] }).populate('teamId').populate('fromId', 'name email').populate('toId', 'name email').sort({ createdAt: -1 }).lean(); return NextResponse.json({ invitations }) }
  catch (error) { console.error('List invitations failed:', error); return errorResponse('Could not load invitations.', 500) }
}
export async function POST(req: NextRequest) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  try {
    const body = await req.json(), teamId = String(body.teamId || ''), toId = String(body.toId || ''), role = String(body.role || '').trim()
    if (!idIsValid(teamId) || !idIsValid(toId) || !role) return errorResponse('Team, recipient and role are required.')
    await connectDB(); const team = await TeamModel.findById(teamId); if (!team) return errorResponse('Team not found.', 404)
    if (String(team.leaderId) !== String(user._id)) return errorResponse('Only the team leader can invite members.', 403)
    if (team.members.some((m: any) => String(m.studentId) === toId)) return errorResponse('That student is already a team member.')
    if (team.members.length >= team.maxSize) return errorResponse('This team is already full.')
    if (await InvitationModel.exists({ teamId, toId, status: 'pending' })) return errorResponse('A pending invitation already exists.')
    const recipient = await StudentModel.findById(toId); if (!recipient) return errorResponse('Student not found.', 404)
    const invitation = await InvitationModel.create({ teamId, fromId: user._id, toId, role, message: String(body.message || '') })
    await ActivityModel.create({ userId: user._id, text: `You invited ${recipient.name} to ${team.name}`, kind: 'invite' })
    return NextResponse.json({ invitation }, { status: 201 })
  } catch (error) { console.error('Send invitation failed:', error); return errorResponse('Could not send invitation.', 500) }
}
