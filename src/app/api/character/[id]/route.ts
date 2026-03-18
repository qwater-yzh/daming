import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const character = await prisma.character.findUnique({
      where: { id },
    })

    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    return NextResponse.json({
      code: 0,
      data: character,
    })
  } catch (error) {
    console.error('Get character error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const { character_name, era, bio, avatar, reputation, items } = body

    const character = await prisma.character.update({
      where: { id },
      data: {
        ...(character_name && { characterName: character_name }),
        ...(era && { era }),
        ...(bio !== undefined && { bio }),
        ...(avatar !== undefined && { avatar }),
        ...(reputation !== undefined && { reputation }),
        ...(items && { items }),
      },
    })

    return NextResponse.json({
      code: 0,
      data: character,
    })
  } catch (error) {
    console.error('Update character error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
