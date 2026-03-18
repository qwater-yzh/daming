'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

// 飞花令关键字
const FLOWER_KEYWORDS = ['月', '花', '春', '秋', '酒', '云', '山', '水', '风', '雨']

interface GameState {
  phase: 'intro' | 'waiting' | 'answering' | 'result'
  round: number
  score: number
  reputation: number
  currentKeyword: string
  playerAnswer: string
  aiResponse: string
  timeLeft: number
}

export default function TangScenePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [gameState, setGameState] = useState<GameState>({
    phase: 'intro',
    round: 1,
    score: 0,
    reputation: 0,
    currentKeyword: '',
    playerAnswer: '',
    aiResponse: '',
    timeLeft: 30,
  })
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    checkAuth()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // 加载游戏进度
  useEffect(() => {
    if (user?.secondmeUserId) {
      loadGameProgress()
    }
  }, [user])

  // 监听游戏阶段变化，自动保存进度
  useEffect(() => {
    if (gameState.phase === 'result' && gameState.score > 0) {
      saveGameProgress()
    }
  }, [gameState.phase, gameState.score])

  const loadGameProgress = async () => {
    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const res = await fetch(`/api/progress?user_id=${userId}&scene_id=tang`)
        const data = await res.json()
        if (data.code === 0 && data.data) {
          setGameState(prev => ({
            ...prev,
            score: data.data.score || 0,
            reputation: data.data.prestige || 0,
          }))
        }
      }
    } catch (e) {
      console.error('Load progress error:', e)
    }
  }

  const saveGameProgress = async () => {
    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            scene_id: 'tang',
            score: gameState.score,
            prestige: gameState.reputation,
            talent: Math.floor(gameState.score * 0.8),
          }),
        })
      }
    } catch (e) {
      console.error('Save progress error:', e)
    }
  }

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
        }
      }
    } catch (e) {
      console.error('Check auth failed:', e)
    } finally {
      setLoading(false)
    }
  }

  const startGame = () => {
    const keyword = FLOWER_KEYWORDS[Math.floor(Math.random() * FLOWER_KEYWORDS.length)]
    setGameState(prev => ({
      ...prev,
      phase: 'waiting',
      currentKeyword: keyword,
      timeLeft: 30,
    }))
    startTimer()
  }

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setGameState(prev => {
        if (prev.timeLeft <= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          return { ...prev, phase: 'result', timeLeft: 0 }
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 }
      })
    }, 1000)
  }

  const submitAnswer = async () => {
    if (!gameState.playerAnswer.trim()) return

    setGameState(prev => ({ ...prev, phase: 'answering' }))

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const res = await fetch(`/api/chat/stream?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `飞花令主题字为"${gameState.currentKeyword}"，请根据这个字作一首七言绝句或五言律诗，要求包含该字：${gameState.playerAnswer}`,
          }),
        })

        if (!res.ok || !res.body) {
          throw new Error('Stream failed')
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let aiResponse = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n').filter(line => line.trim() !== '')

          for (const line of lines) {
            try {
              const data = JSON.parse(line)
              if (data.delta) {
                aiResponse += data.delta
              }
            } catch {
              // 忽略解析错误
            }
          }
        }

        // 评估玩家答案
        const hasKeyword = gameState.playerAnswer.includes(gameState.currentKeyword)
        const scoreGain = hasKeyword ? Math.floor(Math.random() * 20) + 10 : 0
        const repGain = hasKeyword ? Math.floor(Math.random() * 15) + 5 : 0

        setGameState(prev => ({
          ...prev,
          phase: 'result',
          aiResponse: aiResponse,
          score: prev.score + scoreGain,
          reputation: prev.reputation + repGain,
        }))
      }
    } catch (error) {
      console.error('Submit answer error:', error)
      setGameState(prev => ({ ...prev, phase: 'result' }))
    }
  }

  const nextRound = () => {
    const keyword = FLOWER_KEYWORDS[Math.floor(Math.random() * FLOWER_KEYWORDS.length)]
    setGameState(prev => ({
      ...prev,
      phase: 'waiting',
      round: prev.round + 1,
      currentKeyword: keyword,
      playerAnswer: '',
      aiResponse: '',
      timeLeft: 30,
    }))
    startTimer()
  }

  const handleBack = () => {
    router.push('/scenes')
  }

  // 语音播报功能
  const handleSpeak = async (text: string) => {
    if (speaking) {
      // 停止播放
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      setSpeaking(false)
      setAudioUrl(null)
      return
    }

    setSpeaking(true)

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const res = await fetch(`/api/tts/generate?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voice: 'dufu',
            speed: 0.9,
            language: 'zh-CN',
          }),
        })

        const result = await res.json()

        if (result.code === 0 && result.data.audioUrl) {
          // 创建 audio 元素播放
          const audio = new Audio(result.data.audioUrl)
          audioRef.current = audio

          audio.onended = () => {
            setSpeaking(false)
            setAudioUrl(null)
          }

          audio.onerror = () => {
            setSpeaking(false)
            setAudioUrl(null)
          }

          await audio.play()
        } else {
          setSpeaking(false)
        }
      } else {
        // 未登录
        setSpeaking(false)
      }
    } catch (error) {
      console.error('TTS error:', error)
      setSpeaking(false)
    }
  }

  // 流式聊天
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // 滚动到底部
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages])

  // 自由聊天 - 流式版本
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!input.trim() || chatLoading) return

    const userMessage = input.trim()
    setInput('')
    setChatLoading(true)
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }])

    // 添加空的 AI 消息占位
    setChatMessages(prev => [...prev, { role: 'assistant', content: '' }])

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        // 使用流式 API
        const response = await fetch(`/api/chat/stream?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `你是唐代诗人杜甫，在大唐诗会与来客交谈。请以杜甫的口吻回复，保持古风，用文言文或半文言。请用简洁的语言回复，最多200字。${userMessage}`,
          }),
        })

        if (!response.ok || !response.body) {
          const errorData = await response.json()
          throw new Error(errorData?.error || 'Stream failed')
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let aiResponse = ''

        // 获取最后一条 AI 消息的索引
        setChatMessages(prev => {
          const lastIndex = prev.length - 1
          return prev.map((msg, idx) =>
            idx === lastIndex ? { ...msg, content: aiResponse } : msg
          )
        })

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n').filter(line => line.trim() !== '')

          for (const line of lines) {
            try {
              const data = JSON.parse(line)
              // 正确的格式: data.choices[0].delta.content
              if (data.choices && data.choices[0]?.delta?.content) {
                aiResponse += data.choices[0].delta.content
                // 实时更新消息内容
                setChatMessages(prev => {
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
      } else {
        // 未登录时的模拟回复
        const replies = [
          '所言甚是，吾亦有同感。',
          '哈哈，阁下高见！',
          '这个话题，倒是有趣。',
          '容我三思...',
        ]
        setChatMessages(prev => {
          const lastIndex = prev.length - 1
          return prev.map((msg, idx) =>
            idx === lastIndex ? { ...msg, content: replies[Math.floor(Math.random() * replies.length)] } : msg
          )
        })
      }
    } catch (error) {
      console.error('Stream chat error:', error)
      const errorMsg = error instanceof Error ? error.message : '网络错误，请重试'
      setChatMessages(prev => {
        const lastIndex = prev.length - 1
        return prev.map((msg, idx) =>
          idx === lastIndex ? { ...msg, content: `网络错误: ${errorMsg}` } : msg
        )
      })
    } finally {
      setChatLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="tang-scene-loading">
        <div className="loading-spinner"></div>
        <p>正在进入大唐诗会...</p>
      </div>
    )
  }

  return (
    <div className="tang-scene">
      {/* 顶部状态栏 */}
      <header className="tang-header">
        <button className="back-btn" onClick={handleBack}>
          ← 返回
        </button>
        <div className="header-title">
          <span className="era-badge">唐</span>
          <h1>大唐诗会</h1>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-icon">📜</span>
            <span className="stat-value">{gameState.score}</span>
          </div>
          <div className="stat">
            <span className="stat-icon">⭐</span>
            <span className="stat-value">{gameState.reputation}</span>
          </div>
        </div>
      </header>

      <main className="tang-main">
        {/* 左侧：游戏区域 */}
        <div className="game-area">
          {/* 介绍阶段 */}
          {gameState.phase === 'intro' && (
            <div className="game-intro">
              <div className="intro-icon">🎭</div>
              <h2>长安诗会</h2>
              <p>贞观年间，长安城牡丹盛开，皇帝在曲江池设宴，邀请天下文人墨客。你作为一位年轻诗人，应邀参加这场盛会。</p>
              <div className="intro-features">
                <div className="feature">
                  <span className="feature-icon">🌸</span>
                  <span>飞花令对决</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">📝</span>
                  <span>即兴赋诗</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">👥</span>
                  <span>文人社交</span>
                </div>
              </div>
              <button className="start-btn" onClick={startGame}>
                开始参与
              </button>
            </div>
          )}

          {/* 等待/答题阶段 */}
          {(gameState.phase === 'waiting' || gameState.phase === 'answering') && (
            <div className="game-play">
              <div className="round-info">
                <span>第 {gameState.round} 轮</span>
                <div className="timer" style={{ color: gameState.timeLeft <= 10 ? '#C0392B' : '#D4AF37' }}>
                  ⏱️ {gameState.timeLeft}秒
                </div>
              </div>

              <div className="keyword-display">
                <span className="keyword-label">飞花令主题字</span>
                <span className="keyword-char">{gameState.currentKeyword}</span>
              </div>

              <div className="answer-area">
                <textarea
                  className="answer-input"
                  placeholder="请在此输入你的诗句..."
                  value={gameState.playerAnswer}
                  onChange={(e) => setGameState(prev => ({ ...prev, playerAnswer: e.target.value }))}
                  disabled={gameState.phase === 'answering'}
                />
                <button
                  className="submit-btn"
                  onClick={submitAnswer}
                  disabled={gameState.phase === 'answering' || !gameState.playerAnswer.trim()}
                >
                  {gameState.phase === 'answering' ? '提交中...' : '提交诗句'}
                </button>
              </div>

              <div className="hint">
                💡 提示：确保你的诗句中包含主题字「{gameState.currentKeyword}」
              </div>
            </div>
          )}

          {/* 结果阶段 */}
          {gameState.phase === 'result' && (
            <div className="game-result">
              <div className="result-icon">📜</div>
              <h3>本轮得分</h3>
              <div className="result-score">+{gameState.score > (gameState.round - 1) * 30 ? Math.floor(Math.random() * 20) + 10 : 0}</div>

              <div className="ai-poem">
                <div className="poem-header">
                  <h4>诗圣杜甫点评</h4>
                  <button
                    className={`speak-btn ${speaking ? 'speaking' : ''}`}
                    onClick={() => handleSpeak(gameState.aiResponse || '妙哉！此诗意境深远，真千古佳作也。')}
                    title="语音播报"
                  >
                    {speaking ? '🔊' : '🔈'}
                  </button>
                </div>
                <div className="poem-content">
                  {gameState.aiResponse || '妙哉！此诗意境深远，真千古佳作也。'}
                </div>
              </div>

              <div className="result-actions">
                <button className="continue-btn" onClick={nextRound}>
                  下一轮
                </button>
                <button className="exit-btn" onClick={handleBack}>
                  退出诗会
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 右侧：自由聊天区域 */}
        <div className="chat-area">
          <div className="chat-header">
            <h3>与文人雅士畅谈</h3>
            <span className="chat-status">在线</span>
          </div>

          <div className="chat-messages">
            {chatMessages.length === 0 && (
              <div className="chat-welcome">
                <p>贤弟近来可有好诗？</p>
                <p className="sub">长安春色正好，曲江之畔，诗酒人生，岂不快哉？</p>
              </div>
            )}

            {chatMessages.map((msg, index) => (
              <div key={index} className={`chat-message ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'user' ? (user?.nickname?.charAt(0) || '你') : '杜'}
                </div>
                <div className="message-content">{msg.content}</div>
              </div>
            ))}

            {chatLoading && (
              <div className="chat-message assistant">
                <div className="message-avatar">杜</div>
                <div className="message-content typing">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input" onSubmit={handleSendMessage}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="与古人论诗..."
              disabled={chatLoading}
            />
            <button type="submit" disabled={chatLoading || !input.trim()}>
              ➤
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
