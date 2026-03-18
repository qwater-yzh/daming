'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  secondmeUserId: string
  nickname: string
  avatar?: string
  shades: any[]
  softMemories: string[]
}

export default function Home() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentScene, setCurrentScene] = useState(0)

  // 聊天相关状态
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | undefined>(undefined)

  useEffect(() => {
    // 场景轮播
    const sceneInterval = setInterval(() => {
      setCurrentScene((prev) => (prev + 1) % 3)
    }, 5000)

    // 检查 URL 错误参数
    const params = new URLSearchParams(window.location.search)
    const urlError = params.get('error')
    const urlMessage = params.get('message')

    if (urlError) {
      const errorMessages: Record<string, string> = {
        oauth_error: 'OAuth 授权失败',
        missing_code: '缺少授权码',
        auth_failed: `认证失败：${urlMessage || '请重试'}`,
      }
      setError(errorMessages[urlError] || '发生错误')
      window.history.replaceState({}, document.title, window.location.pathname)
    }

    // 检查是否已登录
    const checkAuth = async () => {
      try {
        const userId = document.cookie
          .split('; ')
          .find(row => row.startsWith('user_id='))
          ?.split('=')[1]

        if (!userId) {
          setLoading(false)
          return
        }

        const res = await fetch(`/api/user/info?user_id=${userId}`)
        const data = await res.json()

        if (res.ok && data.code === 0) {
          setUser(data.data)
        } else {
          document.cookie = 'user_id=; path=/; max-age=0'
        }
      } catch (e) {
        console.error('Check auth failed:', e)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()

    return () => clearInterval(sceneInterval)
  }, [])

  const handleLogin = () => {
    window.location.href = '/api/auth/login'
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout')
    document.cookie = 'user_id=; path=/; max-age=0'
    setUser(null)
    window.location.reload()
  }

  // 加载状态
  if (loading) {
    return (
      <main className="background-layer">
        <div className="scene scene-1 active"></div>
        <div className="dark-overlay"></div>
        <div className="login-container">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-[#ECF0F1] text-lg">正在进入古今幻境...</p>
          </div>
        </div>
      </main>
    )
  }

  // 错误状态
  if (error) {
    return (
      <main className="background-layer">
        <div className="scene scene-1 active"></div>
        <div className="dark-overlay"></div>
        <div className="login-container">
          <div className="login-wrapper" style={{ minHeight: 'auto', padding: '3rem' }}>
            <div className="text-center w-full">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#C0392B] flex items-center justify-center">
                <span className="text-4xl">⚠️</span>
              </div>
              <h2 className="text-2xl font-bold text-[#1A1A1A] mb-2">抱歉，出错了</h2>
              <p className="text-[#5D6D7E] mb-6">古今幻境</p>
              <div className="bg-[#faf8f5] rounded-lg p-4 mb-6 border border-[#d0d0d0]">
                <p className="text-[#5D6D7E]">{error}</p>
              </div>
              <button
                onClick={handleLogin}
                className="login-btn"
              >
                重新登录
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  // 未登录状态 - 参考设计稿
  if (!user) {
    return (
      <main className="background-layer">
        {/* 动态背景场景 */}
        <div className={`scene scene-1 ${currentScene === 0 ? 'active' : ''}`}></div>
        <div className={`scene scene-2 ${currentScene === 1 ? 'active' : ''}`}></div>
        <div className={`scene scene-3 ${currentScene === 2 ? 'active' : ''}`}></div>

        {/* 暗色遮罩 */}
        <div className="dark-overlay"></div>

        {/* 登录容器 */}
        <div className="login-container">
          <div className="login-wrapper animate-fade-in">
            {/* 左侧 - 标题和欢迎语 */}
            <div className="login-left">
              <h1 className="title-brush animate-fade-in animate-delay-100">古今幻境</h1>
              <p className="subtitle animate-fade-in animate-delay-200">穿越时空 · 遇见知己</p>

              <div className="decoration-line animate-fade-in animate-delay-200" style={{ margin: '1.5rem 0' }}></div>

              <p className="welcome-text animate-fade-in animate-delay-300">
                欢迎来到古今幻境，一个活态的历史文化体验空间。<br/><br/>
                在这里，你可以扮演历史人物，体验古代文人墨客的诗意生活，<br/>
                参与科举考试、诗会雅集，书写属于自己的历史篇章。
              </p>

              <div className="animate-fade-in animate-delay-400" style={{ marginTop: 'auto' }}>
                <p style={{ color: '#5D6D7E', fontSize: '0.85rem' }}>
                  © 2026 古今幻境 · 活态历史文化体验空间
                </p>
              </div>
            </div>

            {/* 右侧 - 登录表单 */}
            <div className="login-right">
              <h2 className="form-title">欢迎回来</h2>
              <p className="form-desc">登录你的账号，开启历史之旅</p>

              {/* 用户名输入框 */}
              <div className="input-group">
                <label className="input-label">用户名</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="请输入用户名"
                  disabled
                />
              </div>

              {/* 密码输入框 */}
              <div className="input-group">
                <label className="input-label">密码</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="请输入密码"
                  disabled
                />
              </div>

              {/* 登录按钮 */}
              <button
                onClick={handleLogin}
                className="login-btn"
              >
                使&nbsp;用&nbsp;S&nbsp;e&nbsp;c&nbsp;o&nbsp;n&nbsp;d&nbsp;M&nbsp;e&nbsp;账&nbsp;号&nbsp;登&nbsp;录
              </button>

              <p className="bottom-link">
                登录即表示您同意我们的<a href="#">服务条款</a>和<a href="#">隐私政策</a>
              </p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  // 登录后的主页面 - 按照设计稿的三栏布局
  // 简单的消息发送处理
  const handleSendMessage = async (e?: React.FormEvent | React.KeyboardEvent) => {
    if (e) e.preventDefault()
    if (!input.trim() || chatLoading || !user) return

    const userMessage = input.trim()
    setInput('')
    setChatLoading(true)
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])

    try {
      // 使用流式 API
      const response = await fetch(`/api/chat/stream?user_id=${user.secondmeUserId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, session_id: sessionId }),
      })

      if (!response.ok || !response.body) {
        throw new Error('Stream failed')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let assistantMessage = ''

      // 添加空的消息
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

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
              assistantMessage += data.choices[0].delta.content
              // 实时更新最后一条消息
              setMessages(prev => {
                const newMessages = [...prev]
                if (newMessages.length > 0) {
                  newMessages[newMessages.length - 1].content = assistantMessage
                }
                return newMessages
              })
            }
            if (data.session_id) {
              setSessionId(data.session_id)
            }
          } catch {
            // 忽略解析错误
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error)
      setMessages(prev => [...prev, { role: 'assistant', content: '消息发送失败，请重试' }])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="home-layout">
      {/* 左侧边栏 */}
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <h1>古今幻境</h1>
          <p>沉浸式历史体验平台</p>
        </div>

        {/* 用户信息卡片 */}
        <div className="user-card">
          <div className="user-card-header">
            <div className="user-avatar">
              {user.avatar ? (
                <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
              ) : (
                user.nickname.charAt(0)
              )}
            </div>
            <div className="user-info">
              <h3>{user.nickname}</h3>
              <p>大唐 · 诗仙 · 从七品</p>
            </div>
          </div>
          <div className="user-stats">
            <div className="stat-bar">
              <span className="stat-bar-label">声望</span>
              <div className="stat-bar-track">
                <div className="stat-bar-fill prestige" style={{ width: '78%' }}></div>
              </div>
              <span className="stat-bar-value">78%</span>
            </div>
          </div>

          {/* 退出登录按钮 */}
          <button
            onClick={handleLogout}
            className="w-full mt-3 py-2 px-4 rounded-lg border border-[#5D6D7E] text-[#888] text-sm hover:bg-[#5D6D7E] hover:text-white transition-colors"
          >
            退出登录
          </button>
        </div>

        {/* 场景选择 */}
        <div className="scene-card">
          <h4>选择场景</h4>
          <div className="scene-buttons">
            <div className="scene-btn scene-btn-tang" onClick={() => router.push('/scenes?tang')}>
              <div className="scene-btn-icon">🎭</div>
              <div className="scene-btn-label">大唐</div>
            </div>
            <div className="scene-btn scene-btn-ming" onClick={() => router.push('/scenes?ming')}>
              <div className="scene-btn-icon">👑</div>
              <div className="scene-btn-label">大明</div>
            </div>
            <div className="scene-btn scene-btn-yamen" onClick={() => router.push('/scenes?yamen')}>
              <div className="scene-btn-icon">⚖️</div>
              <div className="scene-btn-label">县衙</div>
            </div>
          </div>
          <button className="enter-scene-btn" onClick={() => router.push('/scenes')}>
            进入场景
          </button>
        </div>

        {/* 遇见知己 */}
        <div className="match-card">
          <h4>遇见知己</h4>
          <p>与历史名人智能对话</p>
          <button className="match-btn" onClick={() => router.push('/match')}>
            开始匹配
          </button>
        </div>
      </aside>

      {/* 右侧主聊天区域 */}
      <main className="main-content">
        <div className="chat-window">
          {/* 聊天头部 */}
          <div className="chat-header">
            <div className="chat-header-info">
              <h3>与杜甫论诗</h3>
              <p>在线 · 诗圣</p>
            </div>
            <div className="chat-header-actions">
              <button className="chat-header-btn" title="会话列表">📋</button>
              <button className="chat-header-btn" title="清空对话">🗑️</button>
              <button className="chat-header-btn" title="设置">⚙️</button>
            </div>
          </div>

          {/* 聊天消息 */}
          <div className="chat-messages">
            {/* 默认展示的示例对话 */}
            {messages.length === 0 && (
              <>
                <div className="message ai">
                  <div className="message-avatar ai">杜甫</div>
                  <div className="message-bubble">
                    贤弟近来可好？老夫于草堂之中，正值春光明媚，<br/>
                    不知你有何新作能与老夫共赏？
                  </div>
                </div>
              </>
            )}

            {/* 动态消息 */}
            {messages.map((msg, index) => (
              <div key={index} className={`message ${msg.role}`}>
                <div className={`message-avatar ${msg.role}`}>
                  {msg.role === 'user' ? user.nickname.charAt(0) : '杜甫'}
                </div>
                <div className="message-bubble">{msg.content}</div>
              </div>
            ))}

            {loading && (
              <div className="message ai">
                <div className="message-avatar ai">杜甫</div>
                <div className="message-bubble">
                  <span className="flex gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 聊天输入 */}
          <div className="chat-input-area">
            <div className="chat-input-wrapper">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(e)}
                placeholder="与古人对话..."
                className="chat-input"
                disabled={chatLoading}
              />
              <button
                className="send-btn"
                onClick={handleSendMessage}
                disabled={chatLoading || !input.trim()}
              >
                ➤
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 右侧挂件 */}
      <aside className="widgets">
        {/* 每日诗词 */}
        <div className="widget-card daily-poem">
          <h4>每日诗词</h4>
          <div className="poem-content">
            <div>床前明月光，</div>
            <div>疑是地上霜。</div>
            <div>举头望明月，</div>
            <div>低头思故乡。</div>
            <div className="poem-author">—— 李白《静夜思》</div>
          </div>
        </div>

        {/* 历史足迹 */}
        <div className="widget-card history-trace">
          <h4>历史足迹</h4>
          <div className="trace-list">
            <div className="trace-item">
              <div className="trace-dot"></div>
              <span className="trace-text">完成诗会任务</span>
              <span className="trace-points">+20</span>
            </div>
            <div className="trace-item">
              <div className="trace-dot"></div>
              <span className="trace-text">结识杜甫</span>
              <span className="trace-points">+15</span>
            </div>
            <div className="trace-item">
              <div className="trace-dot"></div>
              <span className="trace-text">首次断案</span>
              <span className="trace-points">+10</span>
            </div>
            <div className="trace-item">
              <div className="trace-dot"></div>
              <span className="trace-text">登录签到</span>
              <span className="trace-points">+5</span>
            </div>
          </div>
        </div>

        {/* 当前状态 */}
        <div className="widget-card status">
          <h4>当前状态</h4>
          <div className="status-list">
            <div className="status-item">
              <span className="status-label">才学</span>
              <div className="status-bar-wrapper">
                <div className="status-bar-track">
                  <div className="status-bar-fill talent" style={{ width: '75%' }}></div>
                </div>
                <span className="status-value">75</span>
              </div>
            </div>
            <div className="status-item">
              <span className="status-label">声望</span>
              <div className="status-bar-wrapper">
                <div className="status-bar-track">
                  <div className="status-bar-fill prestige" style={{ width: '68%' }}></div>
                </div>
                <span className="status-value">68</span>
              </div>
            </div>
            <div className="status-item">
              <span className="status-label">财富</span>
              <div className="status-bar-wrapper">
                <div className="status-bar-track">
                  <div className="status-bar-fill wealth" style={{ width: '50%' }}></div>
                </div>
                <span className="status-value">50</span>
              </div>
            </div>
            <div className="status-item">
              <span className="status-label">人脉</span>
              <div className="status-bar-wrapper">
                <div className="status-bar-track">
                  <div className="status-bar-fill connection" style={{ width: '82%' }}></div>
                </div>
                <span className="status-value">82</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
