import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// 获取用户会话列表
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('user_id')

  if (!userId) {
    return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
  }

  try {
    // 这里可以扩展数据库 schema 来存储会话历史
    // 目前返回空列表
    return NextResponse.json({
      code: 0,
      data: { sessions: [] },
    })
  } catch (error) {
    console.error('Failed to get sessions:', error)
    return NextResponse.json({ error: 'Failed to get sessions' }, { status: 500 })
  }
}
