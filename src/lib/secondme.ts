import { NextResponse } from 'next/server'

const SECONDME_CLIENT_ID = process.env.SECONDME_CLIENT_ID!
const SECONDME_REDIRECT_URI = process.env.SECONDME_REDIRECT_URI!
const SECONDME_OAUTH_URL = process.env.SECONDME_OAUTH_URL!
const SECONDME_ALLOWED_SCOPES = 'user.info,user.info.shades,user.info.softmemory,chat,note.add,voice'

export function getOAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: SECONDME_CLIENT_ID,
    redirect_uri: SECONDME_REDIRECT_URI,
    response_type: 'code',
    scope: SECONDME_ALLOWED_SCOPES,
    state: state,
  })

  return `${SECONDME_OAUTH_URL}?${params.toString()}`
}

export async function getAccessToken(code: string): Promise<{
  accessToken: string
  refreshToken: string
  expiresIn: number
  scope: string[]
}> {
  const response = await fetch(process.env.SECONDME_TOKEN_ENDPOINT!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: SECONDME_REDIRECT_URI,
      client_id: SECONDME_CLIENT_ID,
      client_secret: process.env.SECONDME_CLIENT_SECRET!,
    }),
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get access token: ${result.message || 'Unknown error'}`)
  }

  return {
    accessToken: result.data.accessToken,
    refreshToken: result.data.refreshToken,
    expiresIn: result.data.expiresIn,
    scope: result.data.scope || [],
  }
}

export async function getUserInfo(accessToken: string): Promise<{
  userId: string
  nickname: string
  avatar?: string
  raw: any
}> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/user/info`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get user info: ${result.message || 'Unknown error'}`)
  }

  // 根据文档，返回字段包含：email, name, avatarUrl, route 等
  // 使用 route 作为 userId（如果存在），否则使用 name 或 email
  const data = result.data
  const userId = data.route || data.user_id || data.userId || data.name || data.email || 'unknown'

  return {
    userId,
    nickname: data.name || data.nickname || data.email || 'SecondMe 用户',
    avatar: data.avatarUrl || data.avatar,
    raw: data,
  }
}

export async function getUserShades(accessToken: string): Promise<any[]> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/user/shades`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get user shades: ${result.message || 'Unknown error'}`)
  }

  // shades 是对象数组，包含 shadeName, shadeIcon 等字段
  return result.data.shades || []
}

export async function getSoftMemory(accessToken: string): Promise<string[]> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/user/softmemory`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get soft memory: ${result.message || 'Unknown error'}`)
  }

  // 根据文档返回的是 list 字段
  return result.data.list || result.data.memories || []
}

export async function chat(accessToken: string, message: string, sessionId?: string): Promise<{
  sessionId: string
  response: string
}> {
  const apiUrl = `${process.env.SECONDME_API_BASE_URL}/api/secondme/chat`
  console.log('[chat] Calling API:', apiUrl)

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      message,
      session_id: sessionId,
    }),
  })

  const result = await response.json()
  console.log('[chat] Response:', JSON.stringify(result).substring(0, 200))

  if (result.code !== 0) {
    throw new Error(`Failed to chat: ${result.message || 'Unknown error'}`)
  }

  return {
    sessionId: result.data.session_id,
    response: result.data.response,
  }
}

// SecondMe 角色类型定义
export interface SecondMeCharacter {
  id: string
  name: string
  avatar?: string
  bio?: string
  description?: string
  shades?: string[]
  createdAt?: string
  updatedAt?: string
}

/**
 * 获取用户创建的所有 SecondMe 角色列表
 */
export async function getUserSecondMes(accessToken: string): Promise<SecondMeCharacter[]> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/user/secondmes`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get user secondmes: ${result.message || 'Unknown error'}`)
  }

  // 返回角色列表，可能在 data.secondmes 或 data.list 中
  return result.data.secondmes || result.data.list || result.data || []
}

/**
 * 搜索/发现其他用户的 SecondMe 角色
 */
export async function searchSecondMes(accessToken: string, query?: string, limit = 20): Promise<SecondMeCharacter[]> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('limit', String(limit))

  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/secondmes/search?${params.toString()}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to search secondmes: ${result.message || 'Unknown error'}`)
  }

  return result.data.secondmes || result.data.list || result.data || []
}

/**
 * 获取单个 SecondMe 角色的详细信息
 */
export async function getSecondMeDetail(accessToken: string, secondMeId: string): Promise<SecondMeCharacter> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/secondmes/${secondMeId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get secondme detail: ${result.message || 'Unknown error'}`)
  }

  return result.data
}

// ==================== 流式对话 ====================

/**
 * 流式对话响应类型
 */
export interface StreamChunk {
  delta?: string
  session_id?: string
  done?: boolean
}

/**
 * 流式对话 - Server-Sent Events
 */
export async function* streamChat(
  accessToken: string,
  message: string,
  sessionId?: string
): AsyncGenerator<StreamChunk> {
  // 尝试不同的流式端点
  const endpoints = [
    '/api/secondme/chat/stream',
    '/api/secondme/chat/stream_v2',
    '/api/secondme/act/stream',
  ]

  let response = null
  let lastError = null

  for (const endpoint of endpoints) {
    const apiUrl = `${process.env.SECONDME_API_BASE_URL}${endpoint}`
    console.log('[streamChat] Trying endpoint:', apiUrl)

    try {
      response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message,
          session_id: sessionId,
        }),
      })

      console.log('[streamChat] Response status from', endpoint, ':', response.status)

      if (response.ok && response.body) {
        break
      }

      const errorText = await response.text()
      console.log('[streamChat] Error from', endpoint, ':', errorText)
      lastError = errorText
    } catch (e) {
      lastError = e
      console.error('[streamChat] Exception from', endpoint, ':', e)
    }
  }

  if (!response || !response.ok || !response.body) {
    throw new Error(`Stream chat failed: ${lastError || 'All endpoints failed'}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value)
      const lines = chunk.split('\n').filter(line => line.trim() !== '')

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6))
            yield data
          } catch {
            // 忽略解析错误
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

// ==================== 语音合成 ====================

/**
 * 语音合成配置
 */
export interface TTSConfig {
  text: string
  voice?: string
  speed?: number
  language?: string
}

/**
 * 语音合成 - 生成音频
 */
export async function generateTTS(
  accessToken: string,
  config: TTSConfig
): Promise<{
  audioUrl: string
  duration: number
}> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/tts/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      text: config.text,
      voice: config.voice || 'default',
      speed: config.speed || 1.0,
      language: config.language || 'zh-CN',
    }),
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to generate TTS: ${result.message || 'Unknown error'}`)
  }

  return {
    audioUrl: result.data.audio_url || result.data.url,
    duration: result.data.duration || 0,
  }
}

// ==================== 笔记功能 ====================

/**
 * 笔记内容
 */
export interface NoteContent {
  title?: string
  content: string
  tags?: string[]
  metadata?: Record<string, any>
}

/**
 * 添加笔记
 */
export async function addNote(
  accessToken: string,
  note: NoteContent
): Promise<{
  noteId: string
  createdAt: string
}> {
  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/note/add`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      title: note.title,
      content: note.content,
      tags: note.tags || [],
      metadata: note.metadata || {},
    }),
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to add note: ${result.message || 'Unknown error'}`)
  }

  return {
    noteId: result.data.note_id || result.data.id,
    createdAt: result.data.created_at || result.data.createdAt || new Date().toISOString(),
  }
}

/**
 * 获取笔记列表
 */
export async function getNotes(
  accessToken: string,
  limit = 20,
  offset = 0
): Promise<any[]> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  })

  const response = await fetch(`${process.env.SECONDME_API_BASE_URL}/api/secondme/notes?${params.toString()}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(`Failed to get notes: ${result.message || 'Unknown error'}`)
  }

  return result.data.notes || result.data.list || []
}

// ==================== 个性化推荐 ====================

/**
 * 用户兴趣标签类型
 */
export interface UserShade {
  id: number
  shadeName: string
  confidenceLevel: 'VERY_HIGH' | 'HIGH' | 'MEDIUM' | 'LOW' | 'VERY_LOW'
  shadeDescription?: string
  shadeContent?: string
  hasPublicContent?: boolean
}

/**
 * 场景推荐映射
 */
export const SCENE_RECOMMENDATION_MAP: Record<string, string[]> = {
  // 历史相关标签 -> 场景
  '历史': ['ming', 'yamen'],
  '明史': ['ming'],
  '唐朝': ['tang'],
  '唐诗': ['tang'],
  '诗词': ['tang'],
  '文学': ['tang'],
  '法律': ['yamen'],
  '推理': ['yamen'],
  // 武侠/江湖
  '武侠': ['tang'],
  '江湖': ['tang'],
  // 政治相关
  '政治': ['ming'],
  '经济': ['ming'],
}

/**
 * 基于用户兴趣标签推荐场景
 */
export function recommendScenes(shades: UserShade[]): string[] {
  const sceneScores: Record<string, number> = {
    tang: 0,
    ming: 0,
    yamen: 0,
  }

  for (const shade of shades) {
    const shadeName = shade.shadeName
    const confidence = shade.confidenceLevel

    // 置信度权重
    const weight = {
      'VERY_HIGH': 3,
      'HIGH': 2,
      'MEDIUM': 1,
      'LOW': 0.5,
      'VERY_LOW': 0.25,
    }[confidence] || 1

    // 检查标签是否匹配场景
    for (const [keyword, scenes] of Object.entries(SCENE_RECOMMENDATION_MAP)) {
      if (shadeName.includes(keyword)) {
        for (const scene of scenes) {
          sceneScores[scene] = (sceneScores[scene] || 0) + weight
        }
      }
    }
  }

  // 按得分排序，返回推荐场景
  return Object.entries(sceneScores)
    .sort((a, b) => b[1] - a[1])
    .filter(([, score]) => score > 0)
    .map(([scene]) => scene)
}
