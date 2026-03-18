import { NextRequest, NextResponse } from 'next/server'
import { getNotes } from '@/lib/secondme'
import { getCookieToken } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // 获取用户 accessToken
    const token = await getCookieToken(request)
    if (!token) {
      return NextResponse.json(
        { code: 401, message: '未登录或登录已过期' },
        { status: 401 }
      )
    }

    // 调用 SecondMe API 获取笔记列表
    const notes = await getNotes(token.accessToken, limit, offset)

    return NextResponse.json({
      code: 0,
      data: {
        notes,
        total: notes.length,
      },
    })
  } catch (error) {
    console.error('Get notes error:', error)
    return NextResponse.json(
      { code: 500, message: '获取笔记列表失败' },
      { status: 500 }
    )
  }
}
