import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const current = searchParams.get('current')

    // 获取当前活跃赛季
    if (current === 'true') {
      const season = await prisma.season.findFirst({
        where: { isActive: true },
        orderBy: { startDate: 'desc' },
      })

      if (!season) {
        // 如果没有活跃赛季，返回默认赛季
        const defaultSeason = {
          seasonId: 'default',
          name: '古今幻境',
          theme: '欢迎来到古今幻境，开启你的历史之旅',
          isActive: true,
        }
        return NextResponse.json({
          code: 0,
          data: defaultSeason,
        })
      }

      return NextResponse.json({
        code: 0,
        data: season,
      })
    }

    // 获取所有赛季
    const seasons = await prisma.season.findMany({
      orderBy: { startDate: 'desc' },
    })

    return NextResponse.json({
      code: 0,
      data: seasons,
    })
  } catch (error) {
    console.error('Get seasons error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// 创建新赛季（管理员）
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { season_id, name, theme, start_date, end_date } = body

    if (!season_id || !name || !start_date || !end_date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // 先停用所有赛季
    await prisma.season.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    const season = await prisma.season.create({
      data: {
        seasonId: season_id,
        name,
        theme,
        startDate: new Date(start_date),
        endDate: new Date(end_date),
        isActive: true,
      },
    })

    return NextResponse.json({
      code: 0,
      data: season,
    })
  } catch (error) {
    console.error('Create season error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
