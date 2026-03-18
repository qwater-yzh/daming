import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { chat as secondmeChat } from '@/lib/secondme'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { user_id, character_id, choice, use_ai } = body

    if (!user_id || !choice) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // 获取场景信息
    const scene = await prisma.scene.findUnique({
      where: { sceneId: id },
    })

    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 })
    }

    let result = ''

    // 如果选择使用 AI 生成结果
    if (use_ai) {
      try {
        // 获取用户的 access token
        const user = await prisma.user.findUnique({
          where: { secondmeUserId: user_id },
          select: { accessToken: true },
        })

        if (user?.accessToken) {
          const prompt = `你正在扮演一个历史场景的叙述者。场景背景：${scene.content}。玩家选择了：${choice}。请根据玩家的选择，生成一段后续的故事情节发展，要求符合历史背景，人物反应合理。生成 50-100 字的结果描述。`

          const aiResult = await secondmeChat(user.accessToken, prompt)
          result = aiResult.response
        }
      } catch (aiError) {
        console.error('AI generation error:', aiError)
        // AI 失败时使用默认结果
        result = `你选择了"${choice}"。根据你的选择，故事继续发展...`
      }
    } else {
      // 非 AI 模式，使用默认结果
      result = `你选择了"${choice}"。根据你的选择，故事继续发展...`
    }

    // 记录玩家的选择
    await prisma.plotRecord.create({
      data: {
        userId: user_id,
        sceneId: id,
        characterId: character_id,
        choice,
        result,
      },
    })

    return NextResponse.json({
      code: 0,
      data: {
        scene_id: id,
        choice,
        result,
      },
    })
  } catch (error) {
    console.error('Choose error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
