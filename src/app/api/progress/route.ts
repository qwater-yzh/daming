import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const sceneId = searchParams.get('scene_id')

    if (!userId) {
      return NextResponse.json(
        { code: 400, message: '缺少用户ID' },
        { status: 400 }
      )
    }

    // 获取用户的所有场景进度或指定场景进度
    const where: any = { userId }
    if (sceneId) {
      where.sceneId = sceneId
    }

    const progress = await prisma.gameProgress.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    })

    // 解析 JSON 字段
    const formattedProgress = progress.map(p => ({
      ...p,
      sceneData: p.sceneData ? JSON.parse(p.sceneData) : null,
    }))

    return NextResponse.json({
      code: 0,
      data: sceneId ? (formattedProgress[0] || null) : formattedProgress,
    })
  } catch (error) {
    console.error('Get game progress error:', error)
    return NextResponse.json(
      { code: 500, message: '获取游戏进度失败' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, scene_id, score, level, talent, prestige, national_power, treasury, popular_support, integrity, accuracy, cases_solved, scene_data } = body

    if (!user_id || !scene_id) {
      return NextResponse.json(
        { code: 400, message: '缺少必要参数' },
        { status: 400 }
      )
    }

    // 构建更新数据
    const updateData: any = {
      score: score || 0,
      level: level || 1,
      lastPlayedAt: new Date(),
    }

    // 根据场景类型更新对应字段
    if (scene_id === 'tang') {
      updateData.talent = talent || 0
      updateData.prestige = prestige || 0
    } else if (scene_id === 'ming') {
      updateData.nationalPower = national_power !== undefined ? national_power : 50
      updateData.treasury = treasury !== undefined ? treasury : 50
      updateData.popularSupport = popular_support !== undefined ? popular_support : 50
    } else if (scene_id === 'yamen') {
      updateData.integrity = integrity !== undefined ? integrity : 80
      updateData.accuracy = accuracy || 0
      updateData.casesSolved = cases_solved || 0
    }

    // 场景特定数据
    if (scene_data) {
      updateData.sceneData = JSON.stringify(scene_data)
    }

    // upsert - 存在则更新，不存在则创建
    const progress = await prisma.gameProgress.upsert({
      where: {
        userId_sceneId: {
          userId: user_id,
          sceneId: scene_id,
        },
      },
      update: updateData,
      create: {
        userId: user_id,
        sceneId: scene_id,
        ...updateData,
      },
    })

    return NextResponse.json({
      code: 0,
      data: {
        ...progress,
        sceneData: progress.sceneData ? JSON.parse(progress.sceneData) : null,
      },
      message: '进度保存成功',
    })
  } catch (error) {
    console.error('Save game progress error:', error)
    return NextResponse.json(
      { code: 500, message: '保存游戏进度失败' },
      { status: 500 }
    )
  }
}
