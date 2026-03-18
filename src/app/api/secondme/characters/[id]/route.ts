import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSecondMeDetail, type SecondMeCharacter } from '@/lib/secondme'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: secondMeId } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
    }

    if (!secondMeId) {
      return NextResponse.json({ error: 'Missing character id' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { secondmeUserId: userId },
      select: { accessToken: true },
    })

    if (!user || !user.accessToken) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const character = await getSecondMeDetail(user.accessToken, secondMeId)

    return NextResponse.json({
      code: 0,
      data: character,
    })
  } catch (error) {
    console.error('Get SecondMe character detail error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
