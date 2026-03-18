'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

// 古今幻境角色类型
interface DamingCharacter {
  id: string
  characterName: string
  era?: string
  roleType: string
  bio?: string
  avatar?: string
  reputation: number
  createdAt: string
}

// 身份选项
const ROLE_TIERS = [
  {
    value: 'commoner',
    label: '布衣',
    roles: ['诗人', '书生', '商人', '农民'],
    description: '平民百姓，可参与诗会、市井活动',
  },
  {
    value: 'scholar',
    label: '士族',
    roles: ['县令', '师爷', '商户', '举人'],
    description: '文人阶层，可参与县衙断案、诗会',
  },
  {
    value: 'royal',
    label: '皇族',
    roles: ['皇帝', '亲王', '郡王', '公主'],
    description: '皇室成员，可参与朝政、主持诗会',
  },
]

// 朝代选项
const ERAS = [
  { value: 'tang', label: '唐朝', description: '盛唐气象，万邦来朝' },
  { value: 'song', label: '宋朝', description: '文雅风流，词章鼎盛' },
  { value: 'ming', label: '明朝', description: '刚正肃穆，科举完善' },
]

// 性格标签
const PERSONALITY_TRAITS = [
  { value: 'upright', label: '刚正', description: '直言进谏，不畏权贵' },
  { value: 'diplomatic', label: '圆滑', description: '八面玲珑，左右逢源' },
  { value: 'honest', label: '清廉', description: '廉洁奉公，两袖清风' },
  { value: 'greedy', label: '贪婪', description: '以权谋私，雁过拔毛' },
  { value: 'benevolent', label: '仁厚', description: '宽以待人，体恤民情' },
  { value: 'strict', label: '刻薄', description: '严厉苛刻，不近人情' },
]

export default function CharactersPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [characters, setCharacters] = useState<DamingCharacter[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 表单状态
  const [formData, setFormData] = useState({
    characterName: '',
    roleTier: 'commoner',
    role: '诗人',
    era: 'tang',
    bio: '',
    personality: [] as string[],
  })

  useEffect(() => {
    // 获取用户 ID
    const userIdFromCookie = document.cookie
      .split('; ')
      .find(row => row.startsWith('user_id='))
      ?.split('=')[1]

    if (userIdFromCookie) {
      setUserId(userIdFromCookie)
      fetchCharacters(userIdFromCookie)
    } else {
      setLoading(false)
    }
  }, [])

  const fetchCharacters = async (uid: string) => {
    try {
      const res = await fetch(`/api/character?user_id=${uid}`)
      const data = await res.json()
      if (data.code === 0) {
        setCharacters(data.data)
      }
    } catch (e) {
      console.error('Failed to fetch characters:', e)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId || submitting) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          character_name: formData.characterName,
          era: formData.era,
          role_type: `${formData.roleTier}:${formData.role}`,
          bio: formData.bio,
          personality: JSON.stringify(formData.personality),
        }),
      })

      const data = await res.json()
      if (data.code === 0) {
        setCharacters([data.data, ...characters])
        setShowCreateForm(false)
        resetForm()
      }
    } catch (e) {
      console.error('Failed to create character:', e)
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      characterName: '',
      roleTier: 'commoner',
      role: '诗人',
      era: 'tang',
      bio: '',
      personality: [],
    })
  }

  const handleRoleTierChange = (tier: string) => {
    const tierData = ROLE_TIERS.find(t => t.value === tier)
    setFormData({
      ...formData,
      roleTier: tier,
      role: tierData?.roles[0] || '诗人',
    })
  }

  // 加载状态
  if (loading) {
    return (
      <main className="min-h-screen" style={{ background: 'linear-gradient(135deg, #faf8f5 0%, #f5f0eb 100%)' }}>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-[#5a5a5a]">加载中...</p>
          </div>
        </div>
      </main>
    )
  }

  // 未登录
  if (!userId) {
    return (
      <main className="min-h-screen" style={{ background: 'linear-gradient(135deg, #faf8f5 0%, #f5f0eb 100%)' }}>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <p className="text-[#5a5a5a]">请先登录</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen" style={{ background: 'linear-gradient(135deg, #faf8f5 0%, #f5f0eb 100%)' }}>
      {/* 顶部导航 */}
      <header className="ming-card border-b border-[#f5e6c9]" style={{ background: '#fffefb' }}>
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/')}
              className="text-[#8b6f47] hover:text-[#5a5a5a]"
            >
              ← 返回
            </button>
            <h1 className="text-xl font-bold text-[#2d2d2d]">我的角色</h1>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="ming-btn px-4 py-2 rounded-lg font-medium"
            style={{
              background: 'linear-gradient(180deg, #f5c6c9 0%, #e0a8a8 100%)',
              border: '1px solid #8b6f47',
            }}
          >
            创建角色
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* 角色列表 */}
        {characters.length === 0 ? (
          <div className="ming-card rounded-lg p-12 text-center" style={{ background: '#fffefb' }}>
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-[#f5e6c9] flex items-center justify-center">
              <span className="text-3xl">👤</span>
            </div>
            <h2 className="text-xl font-bold text-[#2d2d2d] mb-2">暂无角色</h2>
            <p className="text-[#5a5a5a] mb-6">创建你的第一个古今幻境角色吧</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="ming-btn px-6 py-3 rounded-lg font-medium"
              style={{
                background: 'linear-gradient(180deg, #f5c6c9 0%, #e0a8a8 100%)',
                border: '1px solid #8b6f47',
              }}
            >
              创建角色
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {characters.map((char) => (
              <div
                key={char.id}
                className="ming-card rounded-lg p-6 cursor-pointer hover:shadow-lg transition-shadow"
                style={{ background: '#fffefb' }}
                onClick={() => router.push(`/characters/${char.id}`)}
              >
                <div className="flex items-start gap-4">
                  {/* 角色头像 */}
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#f5c6c9] to-[#c9daf0] flex items-center justify-center text-2xl font-bold text-[#8b6f47] flex-shrink-0">
                    {char.avatar ? (
                      <img src={char.avatar} alt={char.characterName} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      char.characterName.charAt(0)
                    )}
                  </div>

                  {/* 角色信息 */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-[#2d2d2d] truncate">{char.characterName}</h3>
                    <p className="text-sm text-[#8b6f47]">
                      {char.roleType.split(':')[1] || char.roleType} · {ERAS.find(e => e.value === char.era)?.label || char.era}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs px-2 py-1 bg-[#f5e6c9] text-[#8b6f47] rounded">
                        声望: {char.reputation}
                      </span>
                    </div>
                  </div>
                </div>

                {char.bio && (
                  <p className="text-sm text-[#5a5a5a] mt-4 line-clamp-2">{char.bio}</p>
                )}

                <div className="mt-4 pt-4 border-t border-[#f5e6c9] flex justify-between">
                  <span className="text-xs text-[#8b6f47]">创建于 {new Date(char.createdAt).toLocaleDateString('zh-CN')}</span>
                  <span className="text-[#8b6f47] text-sm">进入幻境 →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 创建角色弹窗 */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="ming-card rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto" style={{ background: '#fffefb' }}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-[#2d2d2d]">创建新角色</h2>
                <button
                  onClick={() => { setShowCreateForm(false); resetForm() }}
                  className="text-[#5a5a5a] hover:text-[#2d2d2d]"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateCharacter} className="space-y-4">
                {/* 角色名称 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">角色名称</label>
                  <input
                    type="text"
                    value={formData.characterName}
                    onChange={(e) => setFormData({ ...formData, characterName: e.target.value })}
                    className="w-full px-4 py-2 border border-[#f5e6c9] rounded-lg bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#c9daf0]"
                    placeholder="请输入角色名称"
                    required
                  />
                </div>

                {/* 身份阶层 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">身份阶层</label>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_TIERS.map((tier) => (
                      <button
                        key={tier.value}
                        type="button"
                        onClick={() => handleRoleTierChange(tier.value)}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          formData.roleTier === tier.value
                            ? 'border-[#8b6f47] bg-[#f5e6c9]'
                            : 'border-[#f5e6c9] hover:border-[#c9daf0]'
                        }`}
                      >
                        <div className="font-medium text-[#2d2d2d]">{tier.label}</div>
                        <div className="text-xs text-[#5a5a5a] mt-1">{tier.roles.join('、')}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 具体身份 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">具体身份</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-4 py-2 border border-[#f5e6c9] rounded-lg bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#c9daf0]"
                  >
                    {ROLE_TIERS.find(t => t.value === formData.roleTier)?.roles.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                {/* 朝代选择 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">所属朝代</label>
                  <div className="grid grid-cols-3 gap-2">
                    {ERAS.map((era) => (
                      <button
                        key={era.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, era: era.value })}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          formData.era === era.value
                            ? 'border-[#8b6f47] bg-[#f5e6c9]'
                            : 'border-[#f5e6c9] hover:border-[#c9daf0]'
                        }`}
                      >
                        <div className="font-medium text-[#2d2d2d]">{era.label}</div>
                        <div className="text-xs text-[#5a5a5a] mt-1">{era.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 性格标签 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">性格标签（可选）</label>
                  <div className="grid grid-cols-2 gap-2">
                    {PERSONALITY_TRAITS.map((trait) => (
                      <button
                        key={trait.value}
                        type="button"
                        onClick={() => {
                          const newPersonality = formData.personality.includes(trait.value)
                            ? formData.personality.filter(p => p !== trait.value)
                            : [...formData.personality, trait.value]
                          setFormData({ ...formData, personality: newPersonality })
                        }}
                        className={`p-2 rounded-lg border text-left text-sm transition-all ${
                          formData.personality.includes(trait.value)
                            ? 'border-[#8b6f47] bg-[#f5e6c9]'
                            : 'border-[#f5e6c9] hover:border-[#c9daf0]'
                        }`}
                      >
                        <span className="text-[#2d2d2d]">{trait.label}</span>
                        <span className="text-[#5a5a5a] text-xs ml-1">- {trait.description}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 角色简介 */}
                <div>
                  <label className="block text-sm font-medium text-[#2d2d2d] mb-1">角色简介（可选）</label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full px-4 py-2 border border-[#f5e6c9] rounded-lg bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#c9daf0]"
                    rows={3}
                    placeholder="描述角色的背景故事..."
                  />
                </div>

                {/* 提交按钮 */}
                <button
                  type="submit"
                  disabled={submitting || !formData.characterName}
                  className="w-full py-3 rounded-lg font-medium transition-all"
                  style={{
                    background: 'linear-gradient(180deg, #f5c6c9 0%, #e0a8a8 100%)',
                    border: '1px solid #8b6f47',
                    opacity: submitting || !formData.characterName ? 0.5 : 1,
                  }}
                >
                  {submitting ? '创建中...' : '创建角色'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
