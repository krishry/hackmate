import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { JoinRequestModel, TeamModel, StudentModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse, idIsValid } from '@/lib/server/http'
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  const { id } = await ctx.params; if (!idIsValid(id)) return errorResponse('Invalid request ID.', 400)
  try {
    const { accept } = await req.json(); if (typeof accept !== 'boolean') return errorResponse('Choose whether to accept the request.')
    await connectDB(); const request = await JoinRequestModel.findById(id); if (!request) return errorResponse('Join request not found.', 404)
    if (request.status !== 'pending') return errorResponse('This request has already been answered.')
    const team = await TeamModel.findById(request.teamId); if (!team) return errorResponse('Team no longer exists.', 404)
    if (String(team.leaderId) !== String(user._id)) return errorResponse('Only the team leader can respond to requests.', 403)
    if (accept) {
      if (team.members.length >= team.maxSize) return errorResponse('The team is full. Increase its size before accepting.')
      if (!team.members.some((m: any) => String(m.studentId) === String(request.studentId))) { team.members.push({ studentId: request.studentId, role: request.role }); team.openRoles = team.openRoles.filter((r: string) => r !== request.role); await team.save() }
    }
    request.status = accept ? 'accepted' : 'rejected'; await request.save()
    const student = await StudentModel.findById(request.studentId).select('name')
    await ActivityModel.create({ userId: user._id, text: accept ? `${student?.name || 'A student'} joined ${team.name} as ${request.role}` : `You declined ${student?.name || 'a student'}'s request to join ${team.name}`, kind: 'request' })
    return NextResponse.json({ request, team })
  } catch (error) { console.error('Respond join request failed:', error); return errorResponse('Could not respond to request.', 500) }
}
