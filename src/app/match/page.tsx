'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface SecondMeCharacter {
  id: string
  name: string
  avatar?: string
  bio?: string
  description?: string
  shades?: string[]
}

// 预设的历史人物角色（用于演示）
const PRESET_CHARACTERS: SecondMeCharacter[] = [
  {
    id: 'li-bai',
    name: '李白',
    bio: '诗仙',
    description: '字太白，号青莲居士，唐代伟大诗人。他的诗歌豪放飘逸，想象丰富，被誉为"诗仙"。',
    shades: ['诗词', '饮酒', '游历'],
  },
  {
    id: 'du-fu',
    name: '杜甫',
    bio: '诗圣',
    description: '字子美，自号少陵野老，唐代伟大诗人。他的诗歌深刻反映了唐代由盛转衰的历史现实，被誉为"诗圣"。',
    shades: ['诗词', '忧国', '民情'],
  },
  {
    id: 'bai-juyi',
    name: '白居易',
    bio: '诗魔',
    description: '字乐天，号香山居士，唐代伟大诗人。他的诗歌通俗易懂，老妪能解。',
    shades: ['诗词', '讽喻', '闲适'],
  },
  {
    id: 'li-qingzhao',
    name: '李清照',
    bio: '词后',
    description: '号易安居士，宋代著名女词人。她的词作清丽婉约，被誉为"词国皇后"。',
    shades: ['诗词', '金石', '词学'],
  },
  {
    id: 'su-dongpo',
    name: '苏轼',
    bio: '文豪',
    description: '字子瞻，号东坡居士，宋代文学家、书画家。他的诗词文赋均有极高成就。',
    shades: ['诗词', '书画', '美食'],
  },
  {
    id: 'zhuge-liang',
    name: '诸葛亮',
    bio: '卧龙',
    description: '字孔明，三国时期蜀汉丞相。他足智多谋，忠贞勤勉，是智慧的象征。',
    shades: ['谋略', '治国', '书法'],
  },
  {
    id: 'zhu-ge-liang',
    name: '范仲淹',
    bio: '范文正',
    description: '字希文，北宋政治家、文学家。他倡导"先天下之忧而忧，后天下之乐而乐"。',
    shades: ['政治', '诗词', '革新'],
  },
  {
    id: 'wang-yangming',
    name: '王阳明',
    bio: '心学大师',
    description: '字伯安，明代著名思想家、哲学家、军事家，心学的创立者。',
    shades: ['哲学', '心学', '军事'],
  },
  {
    id: 'zeng-guofan',
    name: '曾国藩',
    bio: '中兴名臣',
    description: '字伯涵，清代政治家、军事家、文学家，湘军创立者。',
    shades: ['军事', '文学', '理学'],
  },
  {
    id: 'cao-cao',
    name: '曹操',
    bio: '魏武帝',
    description: '字孟德，东汉末年著名政治家、军事家、诗人。',
    shades: ['军事', '政治', '诗词'],
  },
]

export default function MatchPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [characters, setCharacters] = useState<SecondMeCharacter[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [matchedCharacters, setMatchedCharacters] = useState<SecondMeCharacter[]>([])
  const [showMatch, setShowMatch] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [chatTarget, setChatTarget] = useState<SecondMeCharacter | null>(null)

  // 聊天状态
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    // 滚动到底部
    if (showChat && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, showChat])

  const checkAuth = async () => {
    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const res = await fetch(`/api/user/info?user_id=${userId}`)
        const data = await res.json()
        if (res.ok && data.code === 0) {
          setUser(data.data)
          // 加载角色列表
          loadCharacters(userId)
          return
        }
      }
    } catch (e) {
      console.error('Check auth failed:', e)
    } finally {
      // 如果未登录，也加载预设角色
      setCharacters(PRESET_CHARACTERS)
      setLoading(false)
    }
  }

  const loadCharacters = async (userId: string) => {
    try {
      const res = await fetch(`/api/secondme/characters?user_id=${userId}&action=search&limit=20`)
      const data = await res.json()

      if (data.code === 0 && data.data && data.data.length > 0) {
        // 混合预设角色和 SecondMe 角色
        const smChars = data.data.map((c: any) => ({
          id: c.id,
          name: c.name,
          avatar: c.avatar,
          bio: c.bio || 'SecondMe AI',
          description: c.description || c.bio || '',
          shades: c.shades || [],
        }))
        setCharacters([...PRESET_CHARACTERS, ...smChars])
      } else {
        setCharacters(PRESET_CHARACTERS)
      }
    } catch (e) {
      console.error('Load characters failed:', e)
      setCharacters(PRESET_CHARACTERS)
    } finally {
      setLoading(false)
    }
  }

  const handleSwipe = (direction: 'left' | 'right') => {
    const currentChar = characters[currentIndex]

    if (direction === 'right') {
      // 喜欢：添加到匹配列表
      setMatchedCharacters(prev => [...prev, currentChar])
      setShowMatch(true)
      setTimeout(() => setShowMatch(false), 1500)
    }

    // 下一张
    if (currentIndex < characters.length - 1) {
      setCurrentIndex(prev => prev + 1)
    } else {
      // 重新开始
      setCurrentIndex(0)
    }
  }

  const handleChat = (char: SecondMeCharacter) => {
    setChatTarget(char)
    setShowChat(true)
    // 添加初始消息
    setMessages([
      {
        role: 'assistant',
        content: `${char.name}${char.bio ? '·' + char.bio : ''}：阁下光临，寒舍蓬荜生辉。请坐，品茶论道，如何？`,
      },
    ])
  }

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!input.trim() || chatLoading || !chatTarget) return

    const userMessage = input.trim()
    setInput('')
    setChatLoading(true)
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])

    // 添加空的 AI 消息占位
    setMessages(prev => [...prev, { role: 'assistant', content: '' }])

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const response = await fetch(`/api/chat/stream?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `你是${chatTarget.name}${chatTarget.bio ? '·' + chatTarget.bio : ''}。请以这个历史人物的身份和语气与用户交谈，保持古风，用文言文或半文言。用简洁的语言回复，最多150字。${userMessage}`,
          }),
        })

        if (!response.ok || !response.body) {
          throw new Error('Stream failed')
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let aiResponse = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n').filter(line => line.trim() !== '')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                // 正确的格式: data.choices[0].delta.content
                if (data.choices && data.choices[0]?.delta?.content) {
                  aiResponse += data.choices[0].delta.content
                  // 实时更新消息内容
                  setMessages(prev => {
                    const lastIndex = prev.length - 1
                    return prev.map((msg, idx) =>
                      idx === lastIndex ? { ...msg, content: aiResponse } : msg
                    )
                  })
                }
              } catch {
                // 忽略解析错误
              }
            }
          }
        }
      } else {
        // 未登录时的模拟回复
        const replies = [
          '所言甚是，吾亦有同感。',
          '哈哈，阁下高见！',
          '这个话题，倒是有趣。',
          '容我三思...',
        ]
        setMessages(prev => {
          const lastIndex = prev.length - 1
          return prev.map((msg, idx) =>
            idx === lastIndex ? { ...msg, content: replies[Math.floor(Math.random() * replies.length)] } : msg
          )
        })
      }
    } catch (error) {
      console.error('Stream chat error:', error)
      setMessages(prev => {
        const lastIndex = prev.length - 1
        return prev.map((msg, idx) =>
          idx === lastIndex ? { ...msg, content: '网络错误，请重试。' } : msg
        )
      })
    } finally {
      setChatLoading(false)
    }
  }

  // 语音播报功能
  const handleSpeak = async (text: string) => {
    if (speaking) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      setSpeaking(false)
      return
    }

    setSpeaking(true)

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId && text) {
        const res = await fetch(`/api/tts/generate?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voice: 'default',
            speed: 0.9,
            language: 'zh-CN',
          }),
        })

        const result = await res.json()

        if (result.code === 0 && result.data.audioUrl) {
          const audio = new Audio(result.data.audioUrl)
          audioRef.current = audio

          audio.onended = () => setSpeaking(false)
          audio.onerror = () => setSpeaking(false)

          await audio.play()
        } else {
          setSpeaking(false)
        }
      } else {
        setSpeaking(false)
      }
    } catch (error) {
      console.error('TTS error:', error)
      setSpeaking(false)
    }
  }

  const handleBack = () => {
    router.push('/')
  }

  if (loading) {
    return (
      <div className="match-loading">
        <div className="loading-spinner"></div>
        <p>正在寻找知己...</p>
      </div>
    )
  }

  const currentChar = characters[currentIndex]
  const hasMore = currentIndex < characters.length

  return (
    <div className="match-page">
      {/* 顶部导航 */}
      <header className="match-header">
        <button className="back-btn" onClick={handleBack}>
          ← 返回
        </button>
        <h1 className="match-title">遇见知己</h1>
        <div className="header-actions">
          <button className="icon-btn" title="匹配列表" onClick={() => {}}>
            ❤️ {matchedCharacters.length}
          </button>
        </div>
      </header>

      <main className="match-main">
        {/* 匹配提示 */}
        {showMatch && (
          <div className="match-popup">
            <div className="match-hearts">❤️❤️❤️</div>
            <h2>匹配成功！</h2>
            <p>已添加 {chatTarget?.name || currentChar?.name} 到你的知己列表</p>
          </div>
        )}

        {/* 卡片区域 */}
        {hasMore ? (
          <div className="cards-container">
            {/* 下一张卡片（背景） */}
            {currentIndex < characters.length - 1 && (
              <div className="card card-next">
                <div className="card-image">
                  <div className="avatar-placeholder" style={{ background: getAvatarColor(characters[currentIndex + 1].name) }}>
                    {characters[currentIndex + 1].name.charAt(0)}
                  </div>
                </div>
                <div className="card-info">
                  <h3>{characters[currentIndex + 1].name}</h3>
                </div>
              </div>
            )}

            {/* 当前卡片 */}
            <div className="card card-current">
              <div className="card-image">
                {currentChar.avatar ? (
                  <img src={currentChar.avatar} alt={currentChar.name} />
                ) : (
                  <div className="avatar-placeholder" style={{ background: getAvatarColor(currentChar.name) }}>
                    {currentChar.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="card-content">
                <div className="card-header">
                  <h2>{currentChar.name}</h2>
                  {currentChar.bio && <span className="card-title">{currentChar.bio}</span>}
                </div>

                {currentChar.description && (
                  <p className="card-desc">{currentChar.description}</p>
                )}

                {currentChar.shades && currentChar.shades.length > 0 && (
                  <div className="card-tags">
                    {currentChar.shades.map((tag, i) => (
                      <span key={i} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-actions">
                <button
                  className="action-btn skip-btn"
                  onClick={() => handleSwipe('left')}
                  title="跳过"
                >
                  ✕
                </button>
                <button
                  className="action-btn chat-btn"
                  onClick={() => handleChat(currentChar)}
                  title="聊天"
                >
                  💬
                </button>
                <button
                  className="action-btn like-btn"
                  onClick={() => handleSwipe('right')}
                  title="喜欢"
                >
                  ❤️
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="no-more">
            <div className="no-more-icon">🎉</div>
            <h2>今日缘分已尽</h2>
            <p>明日再来，或许有新的知己等你</p>
            <button className="restart-btn" onClick={() => setCurrentIndex(0)}>
              重新开始
            </button>
          </div>
        )}

        {/* 提示 */}
        <div className="swipe-hint">
          <span>← 左滑跳过</span>
          <span>右滑喜欢 →</span>
        </div>
      </main>

      {/* 聊天弹窗 */}
      {showChat && chatTarget && (
        <div className="chat-modal">
          <div className="chat-modal-content">
            <div className="chat-modal-header">
              <button className="close-btn" onClick={() => setShowChat(false)}>
                ← 返回
              </button>
              <div className="chat-target-info">
                <div className="avatar-small" style={{ background: getAvatarColor(chatTarget.name) }}>
                  {chatTarget.name.charAt(0)}
                </div>
                <span>{chatTarget.name}</span>
              </div>
              <div></div>
            </div>

            <div className="chat-messages">
              {messages.map((msg, index) => (
                <div key={index} className={`chat-message ${msg.role}`}>
                  <div className="message-wrapper">
                    <div className="message-content">{msg.content}</div>
                    {msg.role === 'assistant' && msg.content && (
                      <button
                        className={`msg-speak-btn ${speaking ? 'speaking' : ''}`}
                        onClick={() => handleSpeak(msg.content)}
                        title="语音播放"
                      >
                        {speaking ? '🔊' : '🔈'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="chat-message assistant">
                  <div className="message-content typing">
                    <span className="dot"></span>
                    <span className="dot"></span>
                    <span className="dot"></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-form" onSubmit={handleSendMessage}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="与古人对话..."
                disabled={chatLoading}
              />
              <button type="submit" disabled={chatLoading || !input.trim()}>
                发送
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function getAvatarColor(name: string): string {
  const colors = [
    '#C0392B', '#E74C3C', '#9B59B6', '#8E44AD',
    '#3498DB', '#2980B9', '#1ABC9C', '#16A085',
    '#D4AF37', '#F39C12', '#E67E22', '#D35400',
  ]
  const index = name.charCodeAt(0) % colors.length
  return colors[index]
}
