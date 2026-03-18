import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserSecondMes, searchSecondMes, type SecondMeCharacter } from '@/lib/secondme'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const action = searchParams.get('action') // 'list' | 'search'
    const query = searchParams.get('q') || undefined
    const limit = parseInt(searchParams.get('limit') || '20')

    // 获取用户列表需要 user_id
    if (action === 'list' && !userId) {
      return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
    }

    let characters: SecondMeCharacter[] = []

    if (action === 'search') {
      // 搜索模式：需要 user_id 来获取 accessToken
      if (!userId) {
        return NextResponse.json({ error: 'Missing user_id for search' }, { status: 400 })
      }

      const user = await prisma.user.findUnique({
        where: { secondmeUserId: userId },
        select: { accessToken: true },
      })

      if (!user || !user.accessToken) {
        return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
      }

      characters = await searchSecondMes(user.accessToken, query, limit)
    } else {
      // 获取用户自己的角色列表
      if (!userId) {
        return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
      }

      const user = await prisma.user.findUnique({
        where: { secondmeUserId: userId },
        select: { accessToken: true },
      })

      if (!user || !user.accessToken) {
        return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
      }

      characters = await getUserSecondMes(user.accessToken)
    }

    return NextResponse.json({
      code: 0,
      data: characters,
    })
  } catch (error) {
    console.error('Get SecondMe characters error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
