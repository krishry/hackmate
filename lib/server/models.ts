import mongoose, { Schema, type Model } from 'mongoose'

const StudentSchema = new Schema({
  name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true, select: false }, college: { type: String, required: true }, branch: { type: String, required: true },
  year: { type: String, required: true }, bio: { type: String, default: '' }, skills: { type: [Schema.Types.Mixed], default: [] },
  softSkills: { type: [String], default: [] }, interests: { type: [String], default: [] }, experience: { type: String, default: 'Beginner' },
  availability: { type: String, default: 'Available' }, preferredRole: { type: String, default: '' }, projects: { type: [Schema.Types.Mixed], default: [] },
  hackathons: { type: [Schema.Types.Mixed], default: [] }, color: { type: Number, default: 0 },
}, { timestamps: true })

const TeamSchema = new Schema({
  name: { type: String, required: true, trim: true }, competitionId: { type: String, default: '' }, projectIdea: { type: String, default: '' },
  description: { type: String, default: '' }, leaderId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  members: [{ studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true }, role: { type: String, required: true } }],
  maxSize: { type: Number, required: true, min: 1, max: 20 }, requiredSkills: { type: [String], default: [] }, openRoles: { type: [String], default: [] },
  deadline: { type: String, default: '' }, visibility: { type: String, enum: ['public', 'private'], default: 'public' },
}, { timestamps: true })

const InvitationSchema = new Schema({
  teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true }, fromId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
  toId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true }, role: { type: String, required: true }, message: String,
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending', index: true },
}, { timestamps: true })

const JoinRequestSchema = new Schema({
  teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true }, studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  role: { type: String, required: true }, message: String,
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending', index: true },
}, { timestamps: true })

const ActivitySchema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true }, text: { type: String, required: true }, kind: { type: String, required: true } }, { timestamps: true })
const SettingsSchema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, unique: true }, notifications: { type: Schema.Types.Mixed, default: {} }, privacy: { type: Schema.Types.Mixed, default: {} } }, { timestamps: true })

function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema)
}
export const StudentModel = model<any>('Student', StudentSchema)
export const TeamModel = model<any>('Team', TeamSchema)
export const InvitationModel = model<any>('Invitation', InvitationSchema)
export const JoinRequestModel = model<any>('JoinRequest', JoinRequestSchema)
export const ActivityModel = model<any>('Activity', ActivitySchema)
export const SettingsModel = model<any>('Settings', SettingsSchema)
