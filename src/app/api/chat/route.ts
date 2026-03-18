import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json({ code: 400, message: 'Missing user_id' }, { status: 400 })
    }

    const body = await request.json()
    const { message, session_id } = body

    if (!message) {
      return NextResponse.json({ code: 400, message: 'Missing message' }, { status: 400 })
    }

    // 获取用户的 access token
    const { prisma } = await import('@/lib/prisma')
    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
      select: { accessToken: true },
    })

    console.log('[Chat] User token:', {
      hasToken: !!user?.accessToken,
      tokenPrefix: user?.accessToken?.substring(0, 20) || 'none',
    })

    if (!user || !user.accessToken) {
      return NextResponse.json({ code: 401, message: 'User not authenticated' }, { status: 401 })
    }

    // 调用 SecondMe Chat API（非流式）
    const apiUrl = `${process.env.SECONDME_API_BASE_URL}/api/secondme/chat`
    const requestHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${user.accessToken}`,
    }

    console.log('[Chat] Calling:', apiUrl)
    console.log('[Chat] Request headers:', requestHeaders)
    console.log('[Chat] Request body:', JSON.stringify({
      message,
      session_id: session_id || undefined,
    }))

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify({
        message,
        session_id: session_id || undefined,
      }),
    })

    console.log('[Chat] Response headers:', Object.fromEntries(response.headers.entries()))

    console.log('[Chat] Response status:', response.status)

    const result = await response.json()
    console.log('[Chat] Response:', JSON.stringify(result).substring(0, 300))

    if (result.code !== 0) {
      return NextResponse.json(
        { code: result.code || 400, message: result.message || 'Chat failed' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      code: 0,
      data: {
        session_id: result.data.session_id,
        response: result.data.response,
      },
    })
  } catch (error) {
    console.error('Chat error:', error)
    return NextResponse.json(
      { code: 500, message: 'Internal server error' },
      { status: 500 }
    )
  }
}
