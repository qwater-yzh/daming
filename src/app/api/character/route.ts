import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
    }

    const characters = await prisma.character.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      code: 0,
      data: characters,
    })
  } catch (error) {
    console.error('Get characters error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { user_id, character_name, era, role_type, bio, avatar, personality } = body

    if (!user_id || !character_name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const character = await prisma.character.create({
      data: {
        userId: user_id,
        characterName: character_name,
        era,
        roleType: role_type || 'custom',
        bio,
        avatar,
        reputation: 0,
        items: '[]',
        personality: personality || null,
        achievements: '[]',
        stats: JSON.stringify({ wencai: 0, prestige: 0, connection: 0 }),
      },
    })

    return NextResponse.json({
      code: 0,
      data: character,
    })
  } catch (error) {
    console.error('Create character error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
