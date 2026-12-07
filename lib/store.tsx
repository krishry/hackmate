'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { createSeedState, STATE_VERSION } from './data/seed'
import { DEMO_STUDENT_ID } from './data/students'
import { uid, slugify, teamStatus } from './helpers'
import type { Activity, AppState, Settings, Student, Team } from './types'

const STORAGE_KEY = 'hackmate:state'

export interface SignupInput {
  name: string
  email: string
  password: string
  college: string
  branch: string
  year: Student['year']
}

export interface TeamInput {
  name: string
  competitionId: string
  projectIdea: string
  description: string
  maxSize: number
  requiredSkills: string[]
  openRoles: string[]
  deadline: string
  visibility: 'public' | 'private'
  leaderRole: string
}

interface StoreValue {
  hydrated: boolean
  state: AppState
  currentUser: Student | null
  getStudent: (id: string) => Student | undefined
  getTeam: (id: string) => Team | undefined
  loginDemo: () => void
  login: (email: string, password: string) => Promise<boolean>
  signup: (input: SignupInput) => Promise<boolean>
  logout: () => void
  updateProfile: (patch: Partial<Student>) => void
  createTeam: (input: TeamInput) => string | null
  updateTeam: (id: string, patch: Partial<Team>) => void
  removeMember: (teamId: string, studentId: string) => void
  leaveTeam: (teamId: string) => void
  sendInvitation: (teamId: string, toId: string, role: string, message?: string) => boolean
  respondInvitation: (id: string, accept: boolean) => void
  cancelInvitation: (id: string) => void
  requestJoin: (teamId: string, role: string, message?: string) => boolean
  respondJoinRequest: (id: string, accept: boolean) => void
  cancelJoinRequest: (id: string) => void
  updateSettings: (settings: Settings) => void
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === STATE_VERSION) return parsed
    }
  } catch {
    // Corrupt storage falls through to a fresh seed.
  }
  return createSeedState()
}

function toStudent(raw: Record<string, unknown>): Student {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    college: String(raw.college ?? ''),
    branch: String(raw.branch ?? ''),
    year: String(raw.year ?? 'First Year') as Student['year'],
    bio: String(raw.bio ?? ''),
    skills: Array.isArray(raw.skills) ? raw.skills as Student['skills'] : [],
    softSkills: Array.isArray(raw.softSkills) ? raw.softSkills as string[] : [],
    interests: Array.isArray(raw.interests) ? raw.interests as string[] : [],
    experience: (raw.experience ?? 'Beginner') as Student['experience'],
    availability: (raw.availability ?? 'Available') as Student['availability'],
    preferredRole: String(raw.preferredRole ?? ''),
    projects: Array.isArray(raw.projects) ? raw.projects as Student['projects'] : [],
    hackathons: Array.isArray(raw.hackathons) ? raw.hackathons as Student['hackathons'] : [],
    color: typeof raw.color === 'number' ? raw.color : 0,
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(createSeedState)
  const [hydrated, setHydrated] = useState(false)
  const ref = useRef(state)

  useEffect(() => {
    async function initializeStore() {
      const loaded = loadState()

      // Remove old locally stored plaintext-password accounts.
      loaded.accounts = []

      ref.current = loaded
      setState(loaded)

      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        })

        if (response.ok) {
          const data = await response.json()
          const student = toStudent(data.user)

          const next = {
            ...ref.current,
            students: [
              student,
              ...ref.current.students.filter((x) => x.id !== student.id),
            ],
            currentUserId: student.id,
          }

          ref.current = next
          setState(next)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } else if (ref.current.currentUserId !== DEMO_STUDENT_ID) {
          const next = { ...ref.current, currentUserId: null }
          ref.current = next
          setState(next)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        }
      } catch {
        // Keep demo mode available if the backend cannot be reached.
        if (ref.current.currentUserId !== DEMO_STUDENT_ID) {
          const next = { ...ref.current, currentUserId: null }
          ref.current = next
          setState(next)
        }
      } finally {
        setHydrated(true)
      }
    }

    initializeStore()
  }, [])

  const commit = useCallback((updater: (s: AppState) => AppState) => {
    const next = updater(ref.current)
    ref.current = next
    setState(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      toast.error('Could not save changes to local storage.')
    }
  }, [])

  const activity = (text: string, kind: Activity['kind']): Activity => ({
    id: uid('a'),
    text,
    kind,
    date: new Date().toISOString(),
  })

  const value = useMemo<StoreValue>(() => {
    const s = state
    const me = s.currentUserId ? (s.students.find((x) => x.id === s.currentUserId) ?? null) : null
    const nameOf = (id: string, st: AppState = ref.current) => st.students.find((x) => x.id === id)?.name ?? 'Someone'
    const teamOf = (id: string, st: AppState = ref.current) => st.teams.find((x) => x.id === id)

    const addMember = (team: Team, studentId: string, role: string): Team => ({
      ...team,
      members: [...team.members, { studentId, role }],
      openRoles: (() => {
        const idx = team.openRoles.indexOf(role)
        if (idx === -1) return team.openRoles
        const copy = [...team.openRoles]
        copy.splice(idx, 1)
        return copy
      })(),
    })

    return {
      hydrated,
      state: s,
      currentUser: me,
      getStudent: (id) => s.students.find((x) => x.id === id),
      getTeam: (id) => s.teams.find((x) => x.id === id),

      loginDemo: () => {
        commit((st) => ({ ...st, currentUserId: DEMO_STUDENT_ID }))
        toast.success('Welcome back, Aryan!', { description: 'You are exploring HackMate in demo mode.' })
      },

      login: async (email, password) => {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    if (!response.ok) {
      toast.error(data.error || 'Invalid email or password')
      return false
    }

    const student = toStudent(data.user)

    commit((st) => ({
      ...st,
      students: [
        student,
        ...st.students.filter((x) => x.id !== student.id),
      ],
      currentUserId: student.id,
    }))

    toast.success(`Welcome back, ${student.name.split(' ')[0]}!`)
    return true
  } catch {
    toast.error('Could not connect to the server. Please try again.')
    return false
  }
},

signup: async (input) => {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    const data = await response.json()

    if (!response.ok) {
      toast.error(data.error || 'Unable to create account')
      return false
    }

    const student = toStudent(data.user)

    commit((st) => ({
      ...st,
      students: [
        student,
        ...st.students.filter((x) => x.id !== student.id),
      ],
      currentUserId: student.id,
      activities: [
        activity('You joined HackMate', 'system'),
        ...st.activities,
      ],
    }))

    toast.success('Account created', {
      description: 'Complete your profile so teams can find you.',
    })

    return true
  } catch {
    toast.error('Could not connect to the server. Please try again.')
    return false
  }
},

logout: () => {
  commit((st) => ({ ...st, currentUserId: null }))

  fetch('/api/auth/logout', { method: 'POST' }).catch(() => {
    // Local logout still works if the server is temporarily unavailable.
  })

  toast.success('You have been logged out')
},

      updateProfile: (patch) => {
        const uidNow = ref.current.currentUserId
        if (!uidNow) return
        commit((st) => ({
          ...st,
          students: st.students.map((x) => (x.id === uidNow ? { ...x, ...patch } : x)),
          activities: [activity('You updated your profile', 'profile'), ...st.activities],
        }))
        toast.success('Profile updated')
      },

      createTeam: (input) => {
        const uidNow = ref.current.currentUserId
        if (!uidNow) return null
        let id = slugify(input.name) || uid('team')
        if (ref.current.teams.some((x) => x.id === id)) id = `${id}-${uid('t').slice(2, 6)}`
        const team: Team = {
          id,
          name: input.name.trim(),
          competitionId: input.competitionId,
          projectIdea: input.projectIdea.trim(),
          description: input.description.trim(),
          leaderId: uidNow,
          members: [{ studentId: uidNow, role: input.leaderRole ? `Team Leader · ${input.leaderRole}` : 'Team Leader' }],
          maxSize: input.maxSize,
          requiredSkills: input.requiredSkills,
          openRoles: input.openRoles,
          deadline: input.deadline,
          visibility: input.visibility,
          createdAt: new Date().toISOString(),
        }
        commit((st) => ({
          ...st,
          teams: [team, ...st.teams],
          activities: [activity(`You created the team ${team.name}`, 'team'), ...st.activities],
        }))
        toast.success(`${team.name} created`, { description: 'You are the team leader. Start inviting teammates!' })
        return id
      },

      updateTeam: (id, patch) => {
        const team = teamOf(id)
        if (!team) return
        if (patch.maxSize !== undefined && patch.maxSize < team.members.length) {
          toast.error(`Team size cannot be smaller than current members (${team.members.length})`)
          return
        }
        commit((st) => ({ ...st, teams: st.teams.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
        toast.success('Team details saved')
      },

      removeMember: (teamId, studentId) => {
        const team = teamOf(teamId)
        if (!team || studentId === team.leaderId) return
        commit((st) => ({
          ...st,
          teams: st.teams.map((x) =>
            x.id === teamId ? { ...x, members: x.members.filter((m) => m.studentId !== studentId) } : x,
          ),
          activities: [activity(`${nameOf(studentId)} was removed from ${team.name}`, 'team'), ...st.activities],
        }))
        toast.success(`${nameOf(studentId)} removed from ${team.name}`)
      },

      leaveTeam: (teamId) => {
        const uidNow = ref.current.currentUserId
        const team = teamOf(teamId)
        if (!uidNow || !team || team.leaderId === uidNow) return
        commit((st) => ({
          ...st,
          teams: st.teams.map((x) =>
            x.id === teamId ? { ...x, members: x.members.filter((m) => m.studentId !== uidNow) } : x,
          ),
          activities: [activity(`You left ${team.name}`, 'team'), ...st.activities],
        }))
        toast.success(`You left ${team.name}`)
      },

      sendInvitation: (teamId, toId, role, message) => {
        const st0 = ref.current
        const uidNow = st0.currentUserId
        const team = teamOf(teamId)
        if (!uidNow || !team) return false
        if (team.members.some((m) => m.studentId === toId)) {
          toast.error(`${nameOf(toId)} is already in ${team.name}`)
          return false
        }
        if (team.members.length >= team.maxSize) {
          toast.error(`${team.name} is already full`)
          return false
        }
        if (st0.invitations.some((i) => i.teamId === teamId && i.toId === toId && i.status === 'pending')) {
          toast.error(`You already have a pending invitation to ${nameOf(toId)} for this team`)
          return false
        }
        commit((st) => ({
          ...st,
          invitations: [
            {
              id: uid('inv'),
              teamId,
              fromId: uidNow,
              toId,
              role,
              message,
              date: new Date().toISOString().slice(0, 10),
              status: 'pending',
            },
            ...st.invitations,
          ],
          activities: [activity(`You invited ${nameOf(toId)} to ${team.name}`, 'invite'), ...st.activities],
        }))
        toast.success(`Invitation sent to ${nameOf(toId)}`, { description: `${role} · ${team.name}` })
        return true
      },

      respondInvitation: (id, accept) => {
        const st0 = ref.current
        const inv = st0.invitations.find((i) => i.id === id)
        if (!inv || inv.status !== 'pending') return
        const team = teamOf(inv.teamId)
        if (!team) return
        if (accept) {
          if (team.members.length >= team.maxSize) {
            toast.error(`${team.name} is already full`)
            return
          }
          if (team.members.some((m) => m.studentId === inv.toId)) {
            commit((st) => ({
              ...st,
              invitations: st.invitations.map((i) => (i.id === id ? { ...i, status: 'accepted' } : i)),
            }))
            toast.info(`You are already a member of ${team.name}`)
            return
          }
        }
        commit((st) => ({
          ...st,
          invitations: st.invitations.map((i) => (i.id === id ? { ...i, status: accept ? 'accepted' : 'rejected' } : i)),
          teams: accept ? st.teams.map((x) => (x.id === team.id ? addMember(x, inv.toId, inv.role) : x)) : st.teams,
          activities: [
            activity(accept ? `You joined ${team.name} as ${inv.role}` : `You declined the invitation to ${team.name}`, 'invite'),
            ...st.activities,
          ],
        }))
        if (accept) toast.success(`You joined ${team.name}!`, { description: `Role: ${inv.role}` })
        else toast.success('Invitation declined')
      },

      cancelInvitation: (id) => {
        commit((st) => ({
          ...st,
          invitations: st.invitations.map((i) => (i.id === id && i.status === 'pending' ? { ...i, status: 'cancelled' } : i)),
        }))
        toast.success('Invitation cancelled')
      },

      requestJoin: (teamId, role, message) => {
        const st0 = ref.current
        const uidNow = st0.currentUserId
        const team = teamOf(teamId)
        if (!uidNow || !team) return false
        if (team.members.some((m) => m.studentId === uidNow)) {
          toast.error(`You are already a member of ${team.name}`)
          return false
        }
        if (teamStatus(team) === 'Full') {
          toast.error(`${team.name} is already full`)
          return false
        }
        if (st0.joinRequests.some((r) => r.teamId === teamId && r.studentId === uidNow && r.status === 'pending')) {
          toast.error('You already have a pending request for this team')
          return false
        }
        commit((st) => ({
          ...st,
          joinRequests: [
            {
              id: uid('jr'),
              teamId,
              studentId: uidNow,
              role,
              message,
              date: new Date().toISOString().slice(0, 10),
              status: 'pending',
            },
            ...st.joinRequests,
          ],
          activities: [activity(`You requested to join ${team.name}`, 'request'), ...st.activities],
        }))
        toast.success('Join request sent', { description: `${team.name} will review your request.` })
        return true
      },

      respondJoinRequest: (id, accept) => {
        const st0 = ref.current
        const req = st0.joinRequests.find((r) => r.id === id)
        if (!req || req.status !== 'pending') return
        const team = teamOf(req.teamId)
        if (!team) return
        if (accept && team.members.length >= team.maxSize) {
          toast.error(`${team.name} is full. Increase the team size or remove a member first.`)
          return
        }
        const already = team.members.some((m) => m.studentId === req.studentId)
        commit((st) => ({
          ...st,
          joinRequests: st.joinRequests.map((r) => (r.id === id ? { ...r, status: accept ? 'accepted' : 'rejected' } : r)),
          teams:
            accept && !already
              ? st.teams.map((x) => (x.id === team.id ? addMember(x, req.studentId, req.role) : x))
              : st.teams,
          activities: [
            activity(
              accept
                ? `${nameOf(req.studentId)} joined ${team.name} as ${req.role}`
                : `You declined ${nameOf(req.studentId)}'s request to join ${team.name}`,
              'request',
            ),
            ...st.activities,
          ],
        }))
        toast.success(accept ? `${nameOf(req.studentId)} added to ${team.name}` : 'Request rejected')
      },

      cancelJoinRequest: (id) => {
        commit((st) => ({
          ...st,
          joinRequests: st.joinRequests.map((r) => (r.id === id && r.status === 'pending' ? { ...r, status: 'cancelled' } : r)),
        }))
        toast.success('Join request cancelled')
      },

      updateSettings: (settings) => {
        commit((st) => ({ ...st, settings }))
        toast.success('Preferences saved')
      },

      resetDemo: () => {
        const fresh = createSeedState()
        commit((st) => ({ ...fresh, currentUserId: st.currentUserId === DEMO_STUDENT_ID ? DEMO_STUDENT_ID : null }))
        toast.success('Demo data has been reset')
      },
    }
  }, [state, hydrated, commit])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
