'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Evidence {
  id: string
  name: string
  description: string
  importance: 'key' | 'normal' | 'minor'
}

interface Suspect {
  id: string
  name: string
  role: string
  statement: string
  isGuilty: boolean
}

const CASE_DATA = {
  title: '王员外遇害案',
  description: '今日清晨，王员外被发现死于书房之中。现场发现脚印、茶杯碎片、一封书信等线索。',
  evidence: [
    { id: 'e1', name: '脚印', description: '书房地板上的泥土脚印，尺寸较小', importance: 'normal' },
    { id: 'e2', name: '茶杯', description: '碎裂的茶杯，茶水洒落一地', importance: 'normal' },
    { id: 'e3', name: '书信', description: '一封未寄出的书信，内容涉及债务', importance: 'key' },
    { id: 'e4', name: '血迹', description: '窗户旁有少许血迹', importance: 'key' },
    { id: 'e5', name: '玉佩', description: '掉落在地的玉佩，上面刻有"李"字', importance: 'key' },
  ] as Evidence[],
  suspects: [
    { id: 's1', name: '李商人', role: '债务人', statement: '大人明鉴！我虽欠王员外银两，但绝无杀人之心！昨日我确实来过府上，但至多至申时便已离开。', isGuilty: false },
    { id: 's2', name: '张妾', role: '小妾', statement: '老爷昨夜独自在书房饮酒，我于酉时便回房歇息。清晨丫鬟唤醒我时，才知老爷已...呜呜呜...', isGuilty: false },
    { id: 's3', name: '王管家', role: '管家', statement: '小人负责府中大小事务。昨夜巡逻时未见异常，今晨发现老爷时，门窗紧锁，老爷已无气息。', isGuilty: true },
  ] as Suspect[],
  solution: {
    culprit: 's3',
    reasoning: '根据现场留下的玉佩（刻有"李"字，实为管家故意嫁祸）、窗户旁的血迹（是管家行凶时受伤所留）、以及密室状态（管家最后离开，有时间从内部锁门）',
  },
}

export default function YamenScenePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [gameState, setGameState] = useState({
    phase: 'intro' as 'intro' | 'investigating' | 'interrogating' | 'judging' | 'result',
    step: 0,
    selectedEvidence: [] as string[],
    selectedSuspect: null as string | null,
    integrity: 80,  // 清廉度
    accuracy: 0,    // 断案准确率
    popularity: 50, // 百姓爱戴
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
        const res = await fetch(`/api/progress?user_id=${userId}&scene_id=yamen`)
        const data = await res.json()
        if (data.code === 0 && data.data) {
          setGameState(prev => ({
            ...prev,
            integrity: data.data.integrity || 80,
            accuracy: data.data.accuracy || 0,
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
            scene_id: 'yamen',
            score: gameState.accuracy,
            integrity: gameState.integrity,
            accuracy: gameState.accuracy,
            cases_solved: gameState.phase === 'result' ? 1 : 0,
          }),
        })
      }
    } catch (e) {
      console.error('Save progress error:', e)
    }
  }

  // 监听游戏结束，自动保存
  useEffect(() => {
    if (gameState.phase === 'result') {
      saveGameProgress()
    }
  }, [gameState.phase])

  const startCase = () => {
    setGameState(prev => ({ ...prev, phase: 'investigating' }))
  }

  const toggleEvidence = (id: string) => {
    setGameState(prev => ({
      ...prev,
      selectedEvidence: prev.selectedEvidence.includes(id)
        ? prev.selectedEvidence.filter(e => e !== id)
        : [...prev.selectedEvidence, id],
    }))
  }

  const nextStep = () => {
    setGameState(prev => {
      if (prev.phase === 'investigating') {
        return { ...prev, phase: 'interrogating', step: 0 }
      } else if (prev.phase === 'interrogating') {
        return { ...prev, phase: 'judging' }
      }
      return prev
    })
  }

  const selectSuspect = (id: string) => {
    setGameState(prev => ({ ...prev, selectedSuspect: id }))
  }

  const renderJudgment = () => {
    const isCorrect = gameState.selectedSuspect === CASE_DATA.solution.culprit
    const accuracyBonus = isCorrect ? 30 : 0
    const integrityBonus = isCorrect ? 10 : -20

    setGameState(prev => ({
      ...prev,
      phase: 'result',
      accuracy: prev.accuracy + accuracyBonus,
      integrity: Math.max(0, Math.min(100, prev.integrity + integrityBonus)),
    }))
  }

  const handleBack = () => {
    router.push('/scenes')
  }

  if (loading) {
    return (
      <div className="yamen-scene-loading">
        <div className="loading-spinner"></div>
        <p>正在进入县衙...</p>
      </div>
    )
  }

  return (
    <div className="yamen-scene">
      {/* 顶部状态栏 */}
      <header className="yamen-header">
        <button className="back-btn" onClick={handleBack}>
          ← 返回
        </button>
        <div className="header-title">
          <span className="era-badge">明清</span>
          <h1>县衙断案</h1>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-icon">⚖️</span>
            <span className="stat-label">清廉</span>
            <span className="stat-value">{gameState.integrity}%</span>
          </div>
          <div className="stat">
            <span className="stat-icon">🎯</span>
            <span className="stat-label">准度</span>
            <span className="stat-value">{gameState.accuracy}%</span>
          </div>
          <div className="stat">
            <span className="stat-icon">👥</span>
            <span className="stat-label">民望</span>
            <span className="stat-value">{gameState.popularity}</span>
          </div>
        </div>
      </header>

      <main className="yamen-main">
        {/* 左侧：案件区域 */}
        <div className="case-area">
          {gameState.phase === 'intro' && (
            <div className="case-intro">
              <div className="intro-icon">⚖️</div>
              <h2>县衙大堂</h2>
              <p>「明镜高悬」匾额高悬于大堂之上，你作为新任县令，需审理案件、为民做主。</p>
              <div className="intro-features">
                <div className="feature">
                  <span className="feature-icon">🔍</span>
                  <span>现场勘查</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">💬</span>
                  <span>升堂问审</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">📝</span>
                  <span>判词撰写</span>
                </div>
              </div>
              <button className="start-btn" onClick={startCase}>
                升堂受理
              </button>
            </div>
          )}

          {gameState.phase === 'investigating' && (
            <div className="investigation">
              <div className="case-title">
                <span className="case-badge">案件</span>
                <h3>{CASE_DATA.title}</h3>
              </div>
              <p className="case-desc">{CASE_DATA.description}</p>

              <div className="evidence-section">
                <h4>📂 证据列表</h4>
                <p className="hint">选择你认为有价值的证据（可多选）</p>
                <div className="evidence-list">
                  {CASE_DATA.evidence.map((item) => (
                    <div
                      key={item.id}
                      className={`evidence-item ${gameState.selectedEvidence.includes(item.id) ? 'selected' : ''} ${item.importance === 'key' ? 'key' : ''}`}
                      onClick={() => toggleEvidence(item.id)}
                    >
                      <div className="evidence-check">
                        {gameState.selectedEvidence.includes(item.id) ? '✓' : ''}
                      </div>
                      <div className="evidence-info">
                        <span className="evidence-name">{item.name}</span>
                        <span className="evidence-desc">{item.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button className="next-btn" onClick={nextStep}>
                开始问审
              </button>
            </div>
          )}

          {gameState.phase === 'interrogating' && (
            <div className="interrogation">
              <div className="case-title">
                <span className="case-badge">审问</span>
                <h3>{CASE_DATA.title}</h3>
              </div>

              <div className="suspects-section">
                <h4>👥 嫌疑人供词</h4>
                <div className="suspects-list">
                  {CASE_DATA.suspects.map((suspect) => (
                    <div
                      key={suspect.id}
                      className={`suspect-card ${gameState.selectedSuspect === suspect.id ? 'selected' : ''}`}
                      onClick={() => selectSuspect(suspect.id)}
                    >
                      <div className="suspect-header">
                        <span className="suspect-name">{suspect.name}</span>
                        <span className="suspect-role">{suspect.role}</span>
                      </div>
                      <p className="suspect-statement">{suspect.statement}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                className="next-btn"
                onClick={nextStep}
                disabled={!gameState.selectedSuspect}
              >
                宣布判决
              </button>
            </div>
          )}

          {gameState.phase === 'judging' && (
            <div className="judgment">
              <div className="case-title">
                <span className="case-badge">判决</span>
                <h3>{CASE_DATA.title}</h3>
              </div>

              <div className="judgment-content">
                <p className="judgment-intro">堂下所跪之人听着！本官现已查明真相，你可知罪？</p>

                <div className="final-select">
                  <p>你认为凶手是：</p>
                  <div className="select-options">
                    {CASE_DATA.suspects.map((suspect) => (
                      <button
                        key={suspect.id}
                        className={`select-btn ${gameState.selectedSuspect === suspect.id ? 'selected' : ''}`}
                        onClick={() => selectSuspect(suspect.id)}
                      >
                        {suspect.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                className="confirm-btn"
                onClick={renderJudgment}
                disabled={!gameState.selectedSuspect}
              >
                宣判退堂
              </button>
            </div>
          )}

          {gameState.phase === 'result' && (
            <div className="case-result">
              <div className="result-icon">
                {gameState.selectedSuspect === CASE_DATA.solution.culprit ? '✅' : '❌'}
              </div>
              <h3>{gameState.selectedSuspect === CASE_DATA.solution.culprit ? '断案成功' : '断案有误'}</h3>

              <div className="result-details">
                <div className="detail-card">
                  <h4>真凶</h4>
                  <p>{CASE_DATA.suspects.find(s => s.id === CASE_DATA.solution.culprit)?.name}</p>
                </div>
                <div className="detail-card">
                  <h4>你的判决</h4>
                  <p>{CASE_DATA.suspects.find(s => s.id === gameState.selectedSuspect)?.name}</p>
                </div>
                <div className="detail-card">
                  <h4>破案依据</h4>
                  <p>{CASE_DATA.solution.reasoning}</p>
                </div>
              </div>

              <div className="final-scores">
                <div className="score">
                  <span>清廉度</span>
                  <span className="value">{gameState.integrity}%</span>
                </div>
                <div className="score">
                  <span>断案准度</span>
                  <span className="value">{gameState.accuracy}%</span>
                </div>
                <div className="score">
                  <span>百姓爱戴</span>
                  <span className="value">{gameState.popularity}</span>
                </div>
              </div>

              <button className="exit-btn" onClick={handleBack}>
                退堂
              </button>
            </div>
          )}
        </div>

        {/* 右侧：案件信息 */}
        <div className="info-panel">
          <div className="panel-header">
            <h3>案件档案</h3>
          </div>
          <div className="panel-content">
            <div className="info-section">
              <h4>📋 案件信息</h4>
              <div className="info-item">
                <span className="label">案件类型</span>
                <span className="value">杀人案</span>
              </div>
              <div className="info-item">
                <span className="label">发生地点</span>
                <span className="value">王员外府邸</span>
              </div>
              <div className="info-item">
                <span className="label">涉案人员</span>
                <span className="value">{CASE_DATA.suspects.length}人</span>
              </div>
            </div>

            <div className="info-section">
              <h4>⚖️ 断案提示</h4>
              <ul className="tips-list">
                <li>仔细检查每一件证据</li>
                <li>注意嫌疑人的言行举止</li>
                <li>寻找证据之间的关联</li>
                <li>不可轻信片面之词</li>
              </ul>
            </div>

            <div className="info-section">
              <h4>📜 大明律</h4>
              <p className="law-text">
                「凡杀人者，偿命；误杀者，绞；戏杀者，徒三年」
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
