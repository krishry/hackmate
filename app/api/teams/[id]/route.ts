import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { TeamModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse, idIsValid } from '@/lib/server/http'
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  const { id } = await ctx.params; if (!idIsValid(id)) return errorResponse('Invalid team ID.', 400)
  try { await connectDB(); const team = await TeamModel.findById(id).populate('leaderId', 'name email college').populate('members.studentId', 'name email college branch year skills').lean(); if (!team) return errorResponse('Team not found.', 404); if (team.visibility === 'private' && String(team.leaderId?._id || team.leaderId) !== String(user._id) && !team.members.some((m: any) => String(m.studentId?._id || m.studentId) === String(user._id))) return errorResponse('Team not found.', 404); return NextResponse.json({ team }) }
  catch (error) { console.error('Get team failed:', error); return errorResponse('Could not load team.', 500) }
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  const { id } = await ctx.params; if (!idIsValid(id)) return errorResponse('Invalid team ID.', 400)
  try {
    await connectDB(); const team = await TeamModel.findById(id); if (!team) return errorResponse('Team not found.', 404)
    if (String(team.leaderId) !== String(user._id)) return errorResponse('Only the team leader can edit this team.', 403)
    const body = await req.json(), allowed = ['name','competitionId','projectIdea','description','maxSize','requiredSkills','openRoles','deadline','visibility']
    const patch: Record<string, unknown> = {}; for (const key of allowed) if (key in body) patch[key] = body[key]
    if (patch.maxSize !== undefined && Number(patch.maxSize) < team.members.length) return errorResponse('Team size cannot be smaller than the current number of members.')
    Object.assign(team, patch); await team.save(); return NextResponse.json({ team })
  } catch (error) { console.error('Update team failed:', error); return errorResponse('Could not update team.', 500) }
}
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  const { id } = await ctx.params; if (!idIsValid(id)) return errorResponse('Invalid team ID.', 400)
  try { await connectDB(); const team = await TeamModel.findById(id); if (!team) return errorResponse('Team not found.', 404); if (String(team.leaderId) !== String(user._id)) return errorResponse('Only the team leader can delete this team.', 403); await team.deleteOne(); await ActivityModel.create({ userId: user._id, text: `You deleted the team ${team.name}`, kind: 'team' }); return NextResponse.json({ ok: true }) }
  catch (error) { console.error('Delete team failed:', error); return errorResponse('Could not delete team.', 500) }
}
