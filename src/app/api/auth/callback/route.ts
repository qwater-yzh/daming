import { NextResponse } from 'next/server'
import { getAccessToken, getUserInfo, getUserShades, getSoftMemory } from '@/lib/secondme'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const searchParams = url.searchParams
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  // 获取基础 URL（用于重定向）
  const baseUrl = `${url.protocol}//${url.host}`

  console.log('OAuth callback received:', {
    hasCode: !!code,
    codeLength: code?.length,
    state,
    hasError: !!error,
  })

  // 检查 OAuth 错误
  if (error) {
    console.error('OAuth error:', error, searchParams.get('error_description'))
    return NextResponse.redirect(`${baseUrl}/?error=oauth_error`)
  }

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/?error=missing_code`)
  }

  // 验证 state（宽松模式，兼容 WebView）
  const cookieState = request.headers.get('cookie')?.split(';').find(c => c.trim().startsWith('secondme_state='))?.split('=')[1]

  if (!cookieState || cookieState !== state) {
    console.warn('OAuth state 验证失败，可能是跨 WebView 场景，继续处理')
    // 继续处理，不阻止登录
  }

  try {
    console.log('Exchanging code for token...')
    // 获取 access token
    const tokenData = await getAccessToken(code)
    console.log('Token obtained:', {
      accessTokenPrefix: tokenData.accessToken?.slice(0, 10),
      refreshTokenPrefix: tokenData.refreshToken?.slice(0, 10),
      expiresIn: tokenData.expiresIn,
      scope: tokenData.scope,
    })

    // 获取用户信息
    console.log('Fetching user info...')
    const userInfo = await getUserInfo(tokenData.accessToken)
    console.log('User info obtained:', {
      userId: userInfo.userId,
      nickname: userInfo.nickname,
      hasAvatar: !!userInfo.avatar,
      raw: userInfo.raw,
    })

    // 获取兴趣标签
    let shades: any[] = []
    try {
      shades = await getUserShades(tokenData.accessToken)
      console.log('User shades:', shades)
    } catch (e) {
      console.warn('Failed to get user shades:', e)
    }

    // 获取软记忆
    let softMemories: any[] = []
    try {
      softMemories = await getSoftMemory(tokenData.accessToken)
      console.log('Soft memories:', softMemories)
    } catch (e) {
      console.warn('Failed to get soft memory:', e)
    }

    // 计算 token 过期时间
    const tokenExpiresAt = new Date(Date.now() + tokenData.expiresIn * 1000)

    // 保存或更新用户数据
    console.log('Saving user to database...')
    await prisma.user.upsert({
      where: { secondmeUserId: userInfo.userId },
      update: {
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt,
        nickname: userInfo.nickname,
        avatar: userInfo.avatar || undefined,
        shades: JSON.stringify(shades),
        softMemories: JSON.stringify(softMemories),
      },
      create: {
        secondmeUserId: userInfo.userId,
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt,
        nickname: userInfo.nickname,
        avatar: userInfo.avatar || undefined,
        shades: JSON.stringify(shades),
        softMemories: JSON.stringify(softMemories),
      },
    })
    console.log('User saved successfully')

    // 创建会话
    const response = NextResponse.redirect(baseUrl)
    response.cookies.set('user_id', userInfo.userId, {
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    })

    console.log('Redirecting to home page with user_id:', userInfo.userId)
    return response
  } catch (error) {
    console.error('OAuth callback error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const redirectUrl = `${baseUrl}/?error=auth_failed&message=${encodeURIComponent(errorMessage)}`
    console.log('Redirecting to error page:', redirectUrl)
    return NextResponse.redirect(redirectUrl)
  }
}
