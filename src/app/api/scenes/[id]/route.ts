import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { chat } from '@/lib/secondme'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const scene = await prisma.scene.findUnique({
      where: { sceneId: id },
    })

    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 })
    }

    return NextResponse.json({
      code: 0,
      data: scene,
    })
  } catch (error) {
    console.error('Get scene error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
