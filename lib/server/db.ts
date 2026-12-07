import mongoose from 'mongoose'

type Cached = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
const globalWithMongoose = globalThis as typeof globalThis & { mongooseCache?: Cached }
const cached = globalWithMongoose.mongooseCache ?? { conn: null, promise: null }
globalWithMongoose.mongooseCache = cached

export async function connectDB() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('Please define MONGODB_URI in .env.local')
  if (cached.conn) return cached.conn
  if (!cached.promise) cached.promise = mongoose.connect(uri, { bufferCommands: false })
  cached.conn = await cached.promise
  return cached.conn
}
