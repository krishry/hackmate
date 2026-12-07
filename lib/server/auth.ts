import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { StudentModel } from './models'
import { connectDB } from './db'

const COOKIE_NAME = 'hackmate_session'
function getSecret() {
  const value = process.env.AUTH_SECRET
  if (!value || value.length < 32) throw new Error('AUTH_SECRET must be set to a random string of at least 32 characters')
  return new TextEncoder().encode(value)
}
export async function createSession(studentId: string) {
  const token = await new SignJWT({ sub: studentId }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(getSecret())
  const jar = await cookies()
  jar.set(COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })
}
export async function clearSession() {
  const jar = await cookies()
  jar.set(COOKIE_NAME, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 })
}
export async function getCurrentStudent() {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (!payload.sub) return null
    await connectDB()
    return await StudentModel.findById(payload.sub).select('-passwordHash').lean()
  } catch { return null }
}
