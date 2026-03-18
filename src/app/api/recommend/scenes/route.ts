import { NextRequest, NextResponse } from 'next/server'
import { getUserShades, recommendScenes, UserShade } from '@/lib/secondme'
import { getCookieToken } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // 获取用户 accessToken
    const token = await getCookieToken(request)
    if (!token) {
      return NextResponse.json(
        { code: 401, message: '未登录或登录已过期' },
        { status: 401 }
      )
    }

    // 获取用户兴趣标签
    const shades = await getUserShades(token.accessToken)

    // 基于兴趣标签推荐场景
    const recommendedScenes = recommendScenes(shades as UserShade[])

    // 构建推荐结果
    const sceneRecommendations = recommendedScenes.map(sceneId => {
      const sceneMap: Record<string, { id: string; name: string; reason: string }> = {
        tang: {
          id: 'tang',
          name: '大唐诗会',
          reason: '根据您的诗词文学兴趣推荐',
        },
        ming: {
          id: 'ming',
          name: '大明早朝',
          reason: '根据您的历史政治兴趣推荐',
        },
        yamen: {
          id: 'yamen',
          name: '县衙断案',
          reason: '根据您的法律推理兴趣推荐',
        },
      }
      return sceneMap[sceneId] || { id: sceneId, name: sceneId, reason: '' }
    })

    return NextResponse.json({
      code: 0,
      data: {
        userShades: shades,
        recommendedScenes: sceneRecommendations,
        allScenes: ['tang', 'ming', 'yamen'],
      },
    })
  } catch (error) {
    console.error('Recommend scenes error:', error)

    // 如果出错，返回默认推荐
    return NextResponse.json({
      code: 0,
      data: {
        userShades: [],
        recommendedScenes: [
          { id: 'tang', name: '大唐诗会', reason: '探索盛唐诗词文化' },
          { id: 'ming', name: '大明早朝', reason: '体验明朝官场风云' },
          { id: 'yamen', name: '县衙断案', reason: '化身县令审理案件' },
        ],
        allScenes: ['tang', 'ming', 'yamen'],
      },
    })
  }
}
