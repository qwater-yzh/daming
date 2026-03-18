'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface CourtIssue {
  id: string
  title: string
  description: string
  options: { id: string; text: string; effects: { nationalPower: number; treasury: number; popularSupport: number } }[]
}

const COURT_ISSUES: CourtIssue[] = [
  {
    id: '1',
    title: '边关告急',
    description: '北方游牧民族犯境，边关守将请求增援',
    options: [
      { id: 'a', text: '派遣大军驰援', effects: { nationalPower: 10, treasury: -20, popularSupport: 15 } },
      { id: 'b', text: '派遣使者议和', effects: { nationalPower: -5, treasury: -5, popularSupport: 5 } },
      { id: 'c', text: '严令边将死守', effects: { nationalPower: 5, treasury: 0, popularSupport: -10 } },
    ],
  },
  {
    id: '2',
    title: '江南水灾',
    description: '江南地区发生严重水灾，灾民数以万计',
    options: [
      { id: 'a', text: '开仓放粮', effects: { nationalPower: 5, treasury: -25, popularSupport: 20 } },
      { id: 'b', text: '减免赋税', effects: { nationalPower: 0, treasury: -10, popularSupport: 15 } },
      { id: 'c', text: '派遣官员巡视', effects: { nationalPower: 5, treasury: -5, popularSupport: 5 } },
    ],
  },
  {
    id: '3',
    title: '科举舞弊',
    description: '有人举报科举考试中存在舞弊行为',
    options: [
      { id: 'a', text: '严查到底', effects: { nationalPower: 15, treasury: 0, popularSupport: 10 } },
      { id: 'b', text: '低调处理', effects: { nationalPower: -10, treasury: 0, popularSupport: -5 } },
      { id: 'c', text: '甩锅给主考官', effects: { nationalPower: -5, treasury: 0, popularSupport: -15 } },
    ],
  },
]

export default function MingScenePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [gameState, setGameState] = useState({
    phase: 'intro' as 'intro' | 'playing' | 'result',
    day: 1,
    nationalPower: 50,
    treasury: 50,
    popularSupport: 50,
    currentIssue: 0,
    selectedOption: null as string | null,
    history: [] as { day: number; issue: string; choice: string }[],
  })

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  // 加载游戏进度
  useEffect(() => {
    loadGameProgress()
  }, [])

  const loadGameProgress = async () => {
    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (userId) {
        const res = await fetch(`/api/progress?user_id=${userId}&scene_id=ming`)
        const data = await res.json()
        if (data.code === 0 && data.data) {
          setGameState(prev => ({
            ...prev,
            nationalPower: data.data.nationalPower || 50,
            treasury: data.data.treasury || 50,
            popularSupport: data.data.popularSupport || 50,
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
            scene_id: 'ming',
            score: gameState.nationalPower + gameState.treasury + gameState.popularSupport,
            national_power: gameState.nationalPower,
            treasury: gameState.treasury,
            popular_support: gameState.popularSupport,
          }),
        })
      }
    } catch (e) {
      console.error('Save progress error:', e)
    }
  }

  // 监听游戏结束，自动保存
  useEffect(() => {
    if (gameState.phase === 'playing' && gameState.currentIssue >= COURT_ISSUES.length) {
      saveGameProgress()
    }
  }, [gameState.currentIssue])

  const startGame = () => {
    setGameState(prev => ({ ...prev, phase: 'playing' }))
  }

  const handleSelectOption = (optionId: string) => {
    const issue = COURT_ISSUES[gameState.currentIssue]
    const option = issue.options.find(o => o.id === optionId)

    if (!option) return

    setGameState(prev => ({
      ...prev,
      selectedOption: optionId,
      nationalPower: Math.max(0, Math.min(100, prev.nationalPower + option.effects.nationalPower)),
      treasury: Math.max(0, Math.min(100, prev.treasury + option.effects.treasury)),
      popularSupport: Math.max(0, Math.min(100, prev.popularSupport + option.effects.popularSupport)),
    }))
  }

  const confirmChoice = () => {
    const issue = COURT_ISSUES[gameState.currentIssue]
    const option = issue.options.find(o => o.id === gameState.selectedOption)

    setGameState(prev => ({
      ...prev,
      history: [...prev.history, { day: prev.day, issue: issue.title, choice: option?.text || '' }],
      currentIssue: prev.currentIssue + 1,
      day: prev.day + 1,
      selectedOption: null,
    }))
  }

  const handleBack = () => {
    router.push('/scenes')
  }

  if (loading) {
    return (
      <div className="ming-scene-loading">
        <div className="loading-spinner"></div>
        <p>正在进入大明朝廷...</p>
      </div>
    )
  }

  return (
    <div className="ming-scene">
      {/* 顶部状态栏 */}
      <header className="ming-header">
        <button className="back-btn" onClick={handleBack}>
          ← 返回
        </button>
        <div className="header-title">
          <span className="era-badge">明</span>
          <h1>大明早朝</h1>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-icon">⚔️</span>
            <span className="stat-label">国力</span>
            <span className="stat-value">{gameState.nationalPower}</span>
          </div>
          <div className="stat">
            <span className="stat-icon">💰</span>
            <span className="stat-label">国库</span>
            <span className="stat-value">{gameState.treasury}</span>
          </div>
          <div className="stat">
            <span className="stat-icon">❤️</span>
            <span className="stat-label">民心</span>
            <span className="stat-value">{gameState.popularSupport}</span>
          </div>
        </div>
      </header>

      <main className="ming-main">
        {/* 左侧：朝堂决策 */}
        <div className="court-area">
          {gameState.phase === 'intro' && (
            <div className="court-intro">
              <div className="intro-icon">👑</div>
              <h2>大明奉天殿</h2>
              <p>紫禁城内，蟠龙金柱，丹陛下百官朝服。你作为朝廷重臣，每日早参与朝政，处理国家大事。</p>
              <div className="intro-features">
                <div className="feature">
                  <span className="feature-icon">📜</span>
                  <span>奏折批复</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">🗣️</span>
                  <span>朝堂辩论</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">⚖️</span>
                  <span>廷杖危机</span>
                </div>
              </div>
              <button className="start-btn" onClick={startGame}>
                开始听政
              </button>
            </div>
          )}

          {gameState.phase === 'playing' && gameState.currentIssue < COURT_ISSUES.length && (
            <div className="court-decision">
              <div className="day-indicator">
                <span>第 {gameState.day} 日</span>
              </div>

              <div className="issue-card">
                <h3>{COURT_ISSUES[gameState.currentIssue].title}</h3>
                <p>{COURT_ISSUES[gameState.currentIssue].description}</p>
              </div>

              <div className="options-list">
                {COURT_ISSUES[gameState.currentIssue].options.map((option) => (
                  <button
                    key={option.id}
                    className={`option-btn ${gameState.selectedOption === option.id ? 'selected' : ''}`}
                    onClick={() => handleSelectOption(option.id)}
                  >
                    <span className="option-letter">
                      {option.id === 'a' ? '甲' : option.id === 'b' ? '乙' : '丙'}
                    </span>
                    <span className="option-text">{option.text}</span>
                  </button>
                ))}
              </div>

              {gameState.selectedOption && (
                <button className="confirm-btn" onClick={confirmChoice}>
                  确认决策
                </button>
              )}
            </div>
          )}

          {gameState.phase === 'playing' && gameState.currentIssue >= COURT_ISSUES.length && (
            <div className="court-result">
              <div className="result-icon">🏆</div>
              <h3>今日听政结束</h3>

              <div className="final-stats">
                <div className="final-stat">
                  <span className="label">国力</span>
                  <div className="bar">
                    <div className="fill" style={{ width: `${gameState.nationalPower}%`, background: '#C0392B' }}></div>
                  </div>
                  <span className="value">{gameState.nationalPower}</span>
                </div>
                <div className="final-stat">
                  <span className="label">国库</span>
                  <div className="bar">
                    <div className="fill" style={{ width: `${gameState.treasury}%`, background: '#D4AF37' }}></div>
                  </div>
                  <span className="value">{gameState.treasury}</span>
                </div>
                <div className="final-stat">
                  <span className="label">民心</span>
                  <div className="bar">
                    <div className="fill" style={{ width: `${gameState.popularSupport}%`, background: '#27AE60' }}></div>
                  </div>
                  <span className="value">{gameState.popularSupport}</span>
                </div>
              </div>

              <div className="result-summary">
                <h4>为政摘要</h4>
                <ul>
                  {gameState.history.map((record, i) => (
                    <li key={i}>
                      <span className="record-day">第{record.day}日</span>
                      <span className="record-issue">{record.issue}</span>
                      <span className="record-choice">{record.choice}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button className="exit-btn" onClick={handleBack}>
                退出朝堂
              </button>
            </div>
          )}
        </div>

        {/* 右侧：朝堂动态 */}
        <div className="sidebar-panel">
          <div className="panel-header">
            <h3>朝堂动态</h3>
          </div>
          <div className="panel-content">
            <div className="notice-item">
              <span className="notice-time">辰时</span>
              <span className="notice-text">陛下驾临奉天殿</span>
            </div>
            <div className="notice-item">
              <span className="notice-time">巳时</span>
              <span className="notice-text">兵部奏报边关战事</span>
            </div>
            <div className="notice-item">
              <span className="notice-time">午时</span>
              <span className="notice-text">户部奏报灾情</span>
            </div>

            <div className="officers-list">
              <h4>在场大臣</h4>
              <div className="officer">
                <span className="officer-avatar">首</span>
                <span className="officer-name">内阁首辅</span>
              </div>
              <div className="officer">
                <span className="officer-avatar">兵</span>
                <span className="officer-name">兵部尚书</span>
              </div>
              <div className="officer">
                <span className="officer-avatar">户</span>
                <span className="officer-name">户部尚书</span>
              </div>
              <div className="officer">
                <span className="officer-avatar">礼</span>
                <span className="officer-name">礼部尚书</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
