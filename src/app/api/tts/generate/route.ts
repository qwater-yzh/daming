import { NextRequest, NextResponse } from 'next/server'
import { generateTTS } from '@/lib/secondme'
import { getCookieToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const queryUserId = searchParams.get('user_id')

    const body = await request.json()
    const { text, voice, speed, language } = body

    if (!text) {
      return NextResponse.json(
        { code: 400, message: '文本内容不能为空' },
        { status: 400 }
      )
    }

    // 检查文本长度
    if (text.length > 1000) {
      return NextResponse.json(
        { code: 400, message: '文本内容过长，请控制在1000字以内' },
        { status: 400 }
      )
    }

    // 获取用户 accessToken - 优先从查询参数
    let token = null

    if (queryUserId) {
      const user = await prisma.user.findUnique({
        where: { secondmeUserId: queryUserId },
        select: { accessToken: true, refreshToken: true, secondmeUserId: true },
      })
      if (user && user.accessToken) {
        token = {
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          userId: user.secondmeUserId,
        }
      }
    }

    // 尝试从 cookie 获取
    if (!token) {
      token = await getCookieToken(request)
    }

    if (!token) {
      return NextResponse.json(
        { code: 401, message: '未登录或登录已过期' },
        { status: 401 }
      )
    }

    // 调用 TTS API
    const result = await generateTTS(token.accessToken, {
      text,
      voice,
      speed,
      language,
    })

    return NextResponse.json({
      code: 0,
      data: result,
    })
  } catch (error) {
    console.error('TTS generate error:', error)
    return NextResponse.json(
      { code: 500, message: '语音合成失败' },
      { status: 500 }
    )
  }
}
