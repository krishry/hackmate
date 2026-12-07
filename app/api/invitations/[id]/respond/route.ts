import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/server/db'
import { InvitationModel, TeamModel, ActivityModel } from '@/lib/server/models'
import { getCurrentStudent } from '@/lib/server/auth'
import { errorResponse, idIsValid } from '@/lib/server/http'
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStudent(); if (!user) return errorResponse('Authentication required.', 401)
  const { id } = await ctx.params; if (!idIsValid(id)) return errorResponse('Invalid invitation ID.', 400)
  try {
    const { accept } = await req.json(); if (typeof accept !== 'boolean') return errorResponse('Choose whether to accept the invitation.')
    await connectDB(); const invitation = await InvitationModel.findById(id); if (!invitation) return errorResponse('Invitation not found.', 404)
    if (String(invitation.toId) !== String(user._id)) return errorResponse('This invitation belongs to another user.', 403)
    if (invitation.status !== 'pending') return errorResponse('This invitation has already been answered.')
    const team = await TeamModel.findById(invitation.teamId); if (!team) return errorResponse('Team no longer exists.', 404)
    if (accept) {
      if (team.members.length >= team.maxSize) return errorResponse('This team is already full.')
      if (!team.members.some((m: any) => String(m.studentId) === String(user._id))) { team.members.push({ studentId: user._id, role: invitation.role }); team.openRoles = team.openRoles.filter((r: string) => r !== invitation.role); await team.save() }
    }
    invitation.status = accept ? 'accepted' : 'rejected'; await invitation.save()
    await ActivityModel.create({ userId: user._id, text: accept ? `You joined ${team.name} as ${invitation.role}` : `You declined the invitation to ${team.name}`, kind: 'invite' })
    return NextResponse.json({ invitation, team })
  } catch (error) { console.error('Respond invitation failed:', error); return errorResponse('Could not respond to invitation.', 500) }
}
