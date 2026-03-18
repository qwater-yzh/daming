import { NextRequest } from 'next/server'
import { prisma } from './prisma'

/**
 * 从 Cookie 获取用户 token（带自动刷新）
 */
export async function getCookieToken(request: NextRequest): Promise<{
  accessToken: string
  refreshToken: string
  userId: string
} | null> {
  // 从 cookie 获取 user_id
  const userId = request.cookies.get('user_id')?.value

  if (!userId) {
    return null
  }

  // 从数据库获取用户 token
  const user = await prisma.user.findUnique({
    where: { secondmeUserId: userId },
    select: {
      accessToken: true,
      refreshToken: true,
      tokenExpiresAt: true,
      secondmeUserId: true,
    },
  })

  if (!user || !user.accessToken) {
    return null
  }

  // 检查 token 是否即将过期（5分钟内）
  const now = new Date()
  const expiresAt = user.tokenExpiresAt
  const shouldRefresh = expiresAt && (expiresAt.getTime() - now.getTime() < 5 * 60 * 1000)

  // 如果 token 即将过期，尝试刷新
  if (shouldRefresh && user.refreshToken) {
    const refreshed = await refreshAccessToken(user.refreshToken)

    if (refreshed) {
      // 更新数据库中的 token
      const newExpiresAt = new Date(now.getTime() + refreshed.expiresIn * 1000)

      await prisma.user.update({
        where: { secondmeUserId: userId },
        data: {
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
          tokenExpiresAt: newExpiresAt,
        },
      })

      return {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
        userId: user.secondmeUserId,
      }
    }
  }

  return {
    accessToken: user.accessToken,
    refreshToken: user.refreshToken,
    userId: user.secondmeUserId,
  }
}

/**
 * 刷新用户 Access Token
 */
export async function refreshAccessToken(refreshToken: string): Promise<{
  accessToken: string
  refreshToken: string
  expiresIn: number
} | null> {
  try {
    const response = await fetch(process.env.SECONDME_REFRESH_ENDPOINT!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: process.env.SECONDME_CLIENT_ID!,
        client_secret: process.env.SECONDME_CLIENT_SECRET!,
      }),
    })

    const result = await response.json()

    if (result.code !== 0) {
      console.error('Failed to refresh token:', result.message)
      return null
    }

    return {
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken,
      expiresIn: result.data.expiresIn,
    }
  } catch (error) {
    console.error('Refresh token error:', error)
    return null
  }
}

/**
 * 验证 token 是否有效
 */
export async function validateToken(accessToken: string): Promise<boolean> {
  try {
    const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/user/info`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    return response.ok
  } catch {
    return false
  }
}
