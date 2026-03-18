import { NextRequest, NextResponse } from 'next/server'
import { addNote } from '@/lib/secondme'
import { getCookieToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, content, tags, metadata } = body

    if (!content) {
      return NextResponse.json(
        { code: 400, message: '笔记内容不能为空' },
        { status: 400 }
      )
    }

    // 获取用户 accessToken
    const token = await getCookieToken(request)
    if (!token) {
      return NextResponse.json(
        { code: 401, message: '未登录或登录已过期' },
        { status: 401 }
      )
    }

    // 调用 SecondMe API 添加笔记
    const result = await addNote(token.accessToken, {
      title,
      content,
      tags,
      metadata: {
        ...metadata,
        source: 'daming',
        createdFrom: '古今幻境',
      },
    })

    return NextResponse.json({
      code: 0,
      data: result,
      message: '笔记添加成功',
    })
  } catch (error) {
    console.error('Add note error:', error)
    return NextResponse.json(
      { code: 500, message: '添加笔记失败' },
      { status: 500 }
    )
  }
}
