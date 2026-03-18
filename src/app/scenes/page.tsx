'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface Scene {
  id: string
  sceneId: string
  title: string
  description: string
  era: string
  imageUrl?: string
}

const SCENES = [
  {
    id: 'tang',
    sceneId: 'tang_poetry',
    title: '大唐诗会',
    subtitle: '盛唐长安，曲江池畔',
    description: '参加诗会，与李白、杜甫等文人墨客吟诗作对，体验大唐盛世的诗意生活',
    era: '唐朝',
    icon: '🎭',
    color: '#4A235A',
    borderColor: '#E74C3C',
    features: ['飞花令对决', '行卷社交', 'AI辅助作诗'],
    stats: { talent: 85, prestige: 70, wealth: 50 },
  },
  {
    id: 'ming',
    sceneId: 'ming_court',
    title: '大明早朝',
    subtitle: '紫禁城奉天殿',
    description: '参与朝政，奏折批复、朝堂辩论，体验明朝官场的风云变幻',
    era: '明朝',
    icon: '👑',
    color: '#1a1a2e',
    borderColor: '#D4AF37',
    features: ['奏折批复', '朝堂辩论', '廷杖危机'],
    stats: { talent: 60, prestige: 90, wealth: 75 },
  },
  {
    id: 'yamen',
    sceneId: 'yamen_trial',
    title: '县衙断案',
    subtitle: '明清县衙大堂',
    description: '审理案件，现场勘查、问审嫌疑人，撰写判词，体验古代司法文化',
    era: '明清',
    icon: '⚖️',
    color: '#1C2833',
    borderColor: '#5D6D7E',
    features: ['现场勘查', '升堂问审', '判词撰写'],
    stats: { talent: 75, prestige: 80, wealth: 40 },
  },
]

export default function ScenesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedEra, setSelectedEra] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 检查用户登录状态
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

    checkAuth()

    // 检查 URL 参数
    const era = searchParams.get('era')
    if (era) {
      setSelectedEra(era)
    }
  }, [searchParams])

  const handleEnterScene = (scene: typeof SCENES[0]) => {
    // 根据场景类型跳转到不同页面
    if (scene.id === 'tang') {
      router.push(`/scenes/tang`)
    } else if (scene.id === 'ming') {
      router.push(`/scenes/ming`)
    } else if (scene.id === 'yamen') {
      router.push(`/scenes/yamen`)
    }
  }

  const handleBack = () => {
    router.push('/')
  }

  if (loading) {
    return (
      <div className="scenes-loading">
        <div className="loading-spinner"></div>
        <p>正在加载场景...</p>
      </div>
    )
  }

  return (
    <div className="scenes-page">
      {/* 顶部导航 */}
      <header className="scenes-header">
        <button className="back-btn" onClick={handleBack}>
          <span className="back-icon">←</span>
          返回
        </button>
        <h1 className="scenes-title">选择场景</h1>
        <div className="header-placeholder"></div>
      </header>

      {/* 场景列表 */}
      <main className="scenes-main">
        <div className="scenes-intro">
          <h2>穿越时空，遇见历史</h2>
          <p>选择一个你感兴趣的历史时空，开启沉浸式体验</p>
        </div>

        <div className="scenes-grid">
          {SCENES.map((scene, index) => (
            <div
              key={scene.id}
              className={`scene-card ${selectedEra === scene.id ? 'selected' : ''}`}
              style={{
                '--scene-color': scene.color,
                '--scene-border': scene.borderColor,
                animationDelay: `${index * 0.15}s`,
              } as React.CSSProperties}
              onClick={() => handleEnterScene(scene)}
            >
              {/* 场景封面 */}
              <div className="scene-cover">
                <div className="scene-bg" style={{ background: scene.color }}>
                  <span className="scene-icon">{scene.icon}</span>
                </div>
                <div className="scene-era-badge">{scene.era}</div>
              </div>

              {/* 场景信息 */}
              <div className="scene-info">
                <div className="scene-header">
                  <h3>{scene.title}</h3>
                  <span className="scene-subtitle">{scene.subtitle}</span>
                </div>

                <p className="scene-desc">{scene.description}</p>

                {/* 特色玩法 */}
                <div className="scene-features">
                  {scene.features.map((feature, i) => (
                    <span key={i} className="feature-tag">{feature}</span>
                  ))}
                </div>

                {/* 预估属性 */}
                <div className="scene-stats">
                  <div className="stat-item">
                    <span className="stat-label">文采</span>
                    <div className="stat-bar">
                      <div className="stat-fill talent" style={{ width: `${scene.stats.talent}%` }}></div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">声望</span>
                    <div className="stat-bar">
                      <div className="stat-fill prestige" style={{ width: `${scene.stats.prestige}%` }}></div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">财富</span>
                    <div className="stat-bar">
                      <div className="stat-fill wealth" style={{ width: `${scene.stats.wealth}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 进入按钮 */}
              <div className="scene-action">
                <button className="enter-btn">
                  进入场景
                  <span className="enter-arrow">→</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* 用户信息提示 */}
        {user && (
          <div className="user-info-bar">
            <span>当前角色：</span>
            <strong>{user.nickname || '诗人'}</strong>
            <span className="divider">|</span>
            <span>大唐 · 诗仙 · 从七品</span>
          </div>
        )}
      </main>

      {/* 底部装饰 */}
      <footer className="scenes-footer">
        <p>© 2026 古今幻境 · 沉浸式历史体验平台</p>
      </footer>
    </div>
  )
}
