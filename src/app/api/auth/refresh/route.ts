import { NextRequest, NextResponse } from 'next/server'
import { refreshAccessToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json(
        { code: 400, message: '缺少用户ID' },
        { status: 400 }
      )
    }

    // 获取用户的 refresh token
    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
      select: { refreshToken: true },
    })

    if (!user || !user.refreshToken) {
      return NextResponse.json(
        { code: 401, message: '无法刷新 token，请重新登录' },
        { status: 401 }
      )
    }

    // 刷新 token
    const result = await refreshAccessToken(user.refreshToken)

    if (!result) {
      return NextResponse.json(
        { code: 401, message: 'Token 刷新失败，请重新登录' },
        { status: 401 }
      )
    }

    // 更新数据库
    const now = new Date()
    const expiresAt = new Date(now.getTime() + result.expiresIn * 1000)

    await prisma.user.update({
      where: { secondmeUserId: userId },
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        tokenExpiresAt: expiresAt,
      },
    })

    return NextResponse.json({
      code: 0,
      data: {
        expiresIn: result.expiresIn,
        expiresAt: expiresAt.toISOString(),
      },
      message: 'Token 刷新成功',
    })
  } catch (error) {
    console.error('Refresh token API error:', error)
    return NextResponse.json(
      { code: 500, message: '服务器内部错误' },
      { status: 500 }
    )
  }
}
