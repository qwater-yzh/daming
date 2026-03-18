import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const era = searchParams.get('era')

    const where = era ? { era } : {}

    const scenes = await prisma.scene.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      code: 0,
      data: scenes,
    })
  } catch (error) {
    console.error('Get scenes error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// 预置历史场景数据
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body

    // 检查是否需要初始化预置场景
    if (action === 'init_scenes') {
      const existingScenes = await prisma.scene.count()

      if (existingScenes > 0) {
        return NextResponse.json({
          code: 0,
          message: 'Scenes already initialized',
        })
      }

      const presetScenes = [
        {
          sceneId: 'tang_poetry',
          title: '长安诗会',
          description: '大唐盛世，长安城内举办诗会，各路文人墨客齐聚一堂',
          era: '唐朝',
          content: '贞观年间，长安城牡丹盛开，皇帝在曲江池设宴，邀请天下文人。你作为一位年轻诗人，应邀参加这场盛会。',
          choices: JSON.stringify([
            { id: '1', text: '即兴赋诗一首', next: 'tang_poetry_write' },
            { id: '2', text: '静坐观察其他诗人', next: 'tang_poetry_observe' },
            { id: '3', text: '主动与李白交流', next: 'tang_poetry_libai' },
          ]),
        },
        {
          sceneId: 'song_exam',
          title: '科举考场',
          description: '北宋京城，省试考场内，考生们奋笔疾书',
          era: '宋朝',
          content: '你是参加省试的举子，十年寒窗苦读，只为金榜题名。考题已出，是关于"为政以德"的策论。',
          choices: JSON.stringify([
            { id: '1', text: '按照经典论述', next: 'song_exam_classic' },
            { id: '2', text: '结合时政创新', next: 'song_exam_innovate' },
            { id: '3', text: '求稳保守写法', next: 'song_exam_conservative' },
          ]),
        },
        {
          sceneId: 'ming_trade',
          title: '丝绸之路',
          description: '明朝，敦煌莫高窟，商队整装待发',
          era: '明朝',
          content: '你是丝绸之路上的商人，准备前往西域贸易。驼队已经备好，行商路线有三条选择。',
          choices: JSON.stringify([
            { id: '1', text: '经敦煌走北道', next: 'ming_trade_north' },
            { id: '2', text: '经青海走南道', next: 'ming_trade_south' },
            { id: '3', text: '跟随商队一起走', next: 'ming_trade_group' },
          ]),
        },
      ]

      await prisma.scene.createMany({
        data: presetScenes,
      })

      return NextResponse.json({
        code: 0,
        message: 'Scenes initialized successfully',
        data: presetScenes.length,
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Init scenes error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
