import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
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
    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
      select: { accessToken: true },
    })

    console.log('[Chat Stream] User token prefix:', user?.accessToken?.substring(0, 20) || 'none')

    if (!user || !user.accessToken) {
      return NextResponse.json({ code: 401, message: 'User not authenticated' }, { status: 401 })
    }

    // 调用 SecondMe Chat Stream API
    const apiUrl = `${process.env.SECONDME_API_BASE_URL}/api/secondme/chat/stream`
    const requestHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${user.accessToken}`,
    }

    console.log('[Chat Stream] Calling:', apiUrl)
    console.log('[Chat Stream] Request headers:', requestHeaders)
    console.log('[Chat Stream] Request body:', JSON.stringify({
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

    console.log('[Chat Stream] Response status:', response.status)
    console.log('[Chat Stream] Response headers:', Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[Chat Stream] Error:', errorText)
      return NextResponse.json(
        { code: response.status, message: errorText },
        { status: response.status }
      )
    }

    // 处理 SSE 流式响应
    // 格式:
    // event: session
    // data: {"sessionId": "labs_sess_xxx"}
    // data: {"choices": [{"delta": {"content": "你好"}}]}
    // data: [DONE]
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        const decoder = new TextDecoder()

        if (!reader) {
          controller.close()
          return
        }

        let sessionId = session_id
        let buffer = ''

        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })

            // 按行分割，处理完整的行
            const lines = buffer.split('\n')
            buffer = lines.pop() || '' // 保留未完成的行

            for (const line of lines) {
              const trimmedLine = line.trim()

              // 跳过空行
              if (!trimmedLine) continue

              console.log('[Chat Stream] Line:', trimmedLine.substring(0, 100))

              // 处理 event: session
              if (trimmedLine.startsWith('event: ')) {
                continue
              }

              // 处理 data: [DONE] 结束信号
              if (trimmedLine === 'data: [DONE]' || trimmedLine === '[DONE]') {
                controller.enqueue(encoder.encode(
                  JSON.stringify({ done: true, session_id: sessionId }) + '\n'
                ))
                continue
              }

              // 处理 data: {...}
              if (trimmedLine.startsWith('data: ')) {
                try {
                  const data = JSON.parse(trimmedLine.slice(6))

                  // 提取 sessionId
                  if (data.sessionId) {
                    sessionId = data.sessionId
                    controller.enqueue(encoder.encode(
                      JSON.stringify({ session_id: sessionId }) + '\n'
                    ))
                  }

                  // 提取文本内容: choices[0].delta.content
                  if (data.choices && data.choices[0]?.delta?.content) {
                    const content = data.choices[0].delta.content
                    controller.enqueue(encoder.encode(
                      JSON.stringify({ delta: content, session_id: sessionId }) + '\n'
                    ))
                  }
                } catch (e) {
                  console.log('[Chat Stream] Parse error:', e)
                }
              }
            }
          }
        } catch (e) {
          console.error('[Chat Stream] Read error:', e)
        } finally {
          reader.releaseLock()
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat stream error:', error)
    return NextResponse.json(
      { code: 500, message: 'Internal server error' },
      { status: 500 }
    )
  }
}
