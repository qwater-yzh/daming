import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('user_id')

  if (!userId) {
    return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
  }

  try {
    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
      select: {
        shades: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const shades = user.shades ? JSON.parse(user.shades) : []

    return NextResponse.json({
      code: 0,
      data: { shades },
    })
  } catch (error) {
    console.error('Failed to get user shades:', error)
    return NextResponse.json({ error: 'Failed to get user shades' }, { status: 500 })
  }
}
