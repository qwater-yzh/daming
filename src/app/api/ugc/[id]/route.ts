import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const content = await prisma.uGCContent.findUnique({
      where: { id },
    })

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 })
    }

    return NextResponse.json({
      code: 0,
      data: content,
    })
  } catch (error) {
    console.error('Get UGC content error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// 审核内容（批准/拒绝）
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const content = await prisma.uGCContent.update({
      where: { id },
      data: { status },
    })

    return NextResponse.json({
      code: 0,
      data: content,
      message: status === 'approved' ? '内容已通过审核' : '内容已被拒绝',
    })
  } catch (error) {
    console.error('Update UGC content status error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
