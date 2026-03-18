'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Note {
  id: string
  title: string
  content: string
  tags?: string[]
  createdAt: string
  updatedAt?: string
}

export default function NotesPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [saving, setSaving] = useState(false)

  // 编辑器状态
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')

  useEffect(() => {
    checkAuth()
  }, [])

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
          loadNotes(userId)
          return
        }
      }
    } catch (e) {
      console.error('Check auth failed:', e)
    } finally {
      setLoading(false)
    }
  }

  const loadNotes = async (userId: string) => {
    try {
      const res = await fetch(`/api/note/list?user_id=${userId}`)
      const data = await res.json()
      if (data.code === 0) {
        setNotes(data.data.notes || [])
      }
    } catch (e) {
      console.error('Load notes failed:', e)
    }
  }

  const handleSave = async () => {
    if (!content.trim() || saving) return

    setSaving(true)

    try {
      const userId = document.cookie
        .split('; ')
        .find(row => row.startsWith('user_id='))
        ?.split('=')[1]

      if (!userId) return

      const res = await fetch('/api/note/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          title: title || content.slice(0, 20) + '...',
          content,
          tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        }),
      })

      const data = await res.json()

      if (data.code === 0) {
        // 添加到列表
        const newNote: Note = {
          id: data.data.noteId,
          title: title || content.slice(0, 20) + '...',
          content,
          tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
          createdAt: new Date().toISOString(),
        }
        setNotes(prev => [newNote, ...prev])
        closeEditor()
      }
    } catch (e) {
      console.error('Save note failed:', e)
    } finally {
      setSaving(false)
    }
  }

  const openEditor = (note?: Note) => {
    if (note) {
      setEditingNote(note)
      setTitle(note.title)
      setContent(note.content)
      setTags(note.tags?.join(', ') || '')
    } else {
      setEditingNote(null)
      setTitle('')
      setContent('')
      setTags('')
    }
    setShowEditor(true)
  }

  const closeEditor = () => {
    setShowEditor(false)
    setEditingNote(null)
  }

  const handleBack = () => {
    router.push('/')
  }

  if (loading) {
    return (
      <div className="notes-loading">
        <div className="loading-spinner"></div>
        <p>加载笔记中...</p>
      </div>
    )
  }

  // 未登录
  if (!user) {
    return (
      <div className="notes-page">
        <header className="notes-header">
          <button className="back-btn" onClick={handleBack}>← 返回</button>
          <h1>我的笔记</h1>
          <div></div>
        </header>
        <main className="notes-main">
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h2>请先登录</h2>
            <p>登录后可保存你的诗作和笔记</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="notes-page">
      {/* 顶部导航 */}
      <header className="notes-header">
        <button className="back-btn" onClick={handleBack}>← 返回</button>
        <h1>我的笔记</h1>
        <button className="add-btn" onClick={() => openEditor()}>+ 新建</button>
      </header>

      <main className="notes-main">
        {notes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h2>暂无笔记</h2>
            <p>记录你的诗作、感悟和创作</p>
            <button className="create-btn" onClick={() => openEditor()}>创建第一篇</button>
          </div>
        ) : (
          <div className="notes-grid">
            {notes.map((note) => (
              <div key={note.id} className="note-card" onClick={() => openEditor(note)}>
                <h3>{note.title}</h3>
                <p className="note-preview">{note.content.slice(0, 100)}...</p>
                <div className="note-meta">
                  <span className="note-date">{new Date(note.createdAt).toLocaleDateString('zh-CN')}</span>
                  {note.tags && note.tags.length > 0 && (
                    <div className="note-tags">
                      {note.tags.slice(0, 2).map((tag, i) => (
                        <span key={i} className="note-tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* 笔记编辑器弹窗 */}
      {showEditor && (
        <div className="editor-modal">
          <div className="editor-content">
            <div className="editor-header">
              <h2>{editingNote ? '编辑笔记' : '新建笔记'}</h2>
              <button className="close-btn" onClick={closeEditor}>✕</button>
            </div>

            <div className="editor-body">
              <input
                type="text"
                className="title-input"
                placeholder="标题（可选）"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <textarea
                className="content-input"
                placeholder="写下你的诗作、感悟..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={10}
              />

              <input
                type="text"
                className="tags-input"
                placeholder="标签（用逗号分隔，如：诗词、大唐）"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>

            <div className="editor-footer">
              <button className="cancel-btn" onClick={closeEditor}>取消</button>
              <button
                className="save-btn"
                onClick={handleSave}
                disabled={!content.trim() || saving}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
