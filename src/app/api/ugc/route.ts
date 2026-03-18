import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const author_id = searchParams.get('author_id')
    const content_type = searchParams.get('type')

    const where: any = {}

    if (status) {
      where.status = status
    } else {
      // 默认只显示已审核通过的内容
      where.status = 'approved'
    }

    if (author_id) {
      where.authorId = author_id
    }

    if (content_type) {
      where.contentType = content_type
    }

    const contents = await prisma.uGCContent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      code: 0,
      data: contents,
    })
  } catch (error) {
    console.error('Get UGC contents error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { author_id, title, content_type, content, season_id } = body

    if (!author_id || !title || !content_type || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const ugcContent = await prisma.uGCContent.create({
      data: {
        authorId: author_id,
        title,
        contentType: content_type,
        content,
        seasonId: season_id,
        status: 'pending',
      },
    })

    return NextResponse.json({
      code: 0,
      data: ugcContent,
      message: '内容已提交，等待审核',
    })
  } catch (error) {
    console.error('Create UGC content error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
