import { NextResponse } from 'next/server'
import { getOAuthUrl } from '@/lib/secondme'
import { randomBytes } from 'crypto'

export async function GET() {
  const state = randomBytes(32).toString('hex')

  const oauthUrl = getOAuthUrl(state)

  const response = NextResponse.redirect(oauthUrl)
  response.cookies.set('secondme_state', state, {
    httpOnly: true,
    secure: false, // 开发环境允许 HTTP
    sameSite: 'lax',
    maxAge: 60 * 10, // 10 minutes
    path: '/',
  })

  return response
}
