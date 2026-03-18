import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserInfo, getUserShades, getSoftMemory, UserShade } from '@/lib/secondme'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('user_id')
  const sync = searchParams.get('sync') === 'true'

  if (!userId) {
    return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
  }

  try {
    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 如果需要同步，从 SecondMe API 获取最新数据
    if (sync && user.accessToken) {
      try {
        // 获取用户基本信息
        const userInfo = await getUserInfo(user.accessToken)

        // 获取兴趣标签
        const shades = await getUserShades(user.accessToken)

        // 获取软记忆
        const softMemories = await getSoftMemory(user.accessToken)

        // 更新数据库
        await prisma.user.update({
          where: { secondmeUserId: userId },
          data: {
            nickname: userInfo.nickname,
            avatar: userInfo.avatar,
            shades: JSON.stringify(shades),
            softMemories: JSON.stringify(softMemories),
          },
        })

        return NextResponse.json({
          code: 0,
          data: {
            secondmeUserId: userId,
            nickname: userInfo.nickname,
            avatar: userInfo.avatar,
            shades,
            softMemories,
            synced: true,
            updatedAt: new Date().toISOString(),
          },
        })
      } catch (syncError) {
        console.error('Sync error:', syncError)
        // 如果同步失败，返回数据库中的旧数据
      }
    }

    // 返回数据库中的用户信息
    return NextResponse.json({
      code: 0,
      data: {
        id: user.id,
        secondmeUserId: user.secondmeUserId,
        nickname: user.nickname,
        avatar: user.avatar,
        shades: user.shades ? JSON.parse(user.shades) : [],
        softMemories: user.softMemories ? JSON.parse(user.softMemories) : [],
        createdAt: user.createdAt,
      },
    })
  } catch (error) {
    console.error('Failed to get user info:', error)
    return NextResponse.json({ error: 'Failed to get user info' }, { status: 500 })
  }
}
