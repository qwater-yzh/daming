'use client'

import { useEffect, useState } from 'react'

export default function TestPage() {
  const [result, setResult] = useState('')

  useEffect(() => {
    testAPI()
  }, [])

  const testAPI = async () => {
    const userId = document.cookie
      .split('; ')
      .find(row => row.startsWith('user_id='))
      ?.split('=')[1]

    if (!userId) {
      setResult('No user_id found in cookie')
      return
    }

    setResult('Testing with user_id: ' + userId + '\n\n')

    try {
      // 测试用户信息 API
      setResult(prev => prev + '1. Testing /api/user/info...\n')
      const userRes = await fetch(`/api/user/info?user_id=${userId}`)
      const userData = await userRes.json()
      setResult(prev => prev + 'Status: ' + userRes.status + '\n')
      setResult(prev => prev + 'Response: ' + JSON.stringify(userData, null, 2) + '\n\n')

      // 测试 chat stream API
      setResult(prev => prev + '2. Testing /api/chat/stream...\n')
      const chatRes = await fetch(`/api/chat/stream?user_id=${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '你好' })
      })

      setResult(prev => prev + 'Status: ' + chatRes.status + '\n')
      const chatText = await chatRes.text()
      setResult(prev => prev + 'Response: ' + chatText.substring(0, 500) + '\n')

    } catch (e: any) {
      setResult(prev => prev + 'Error: ' + e.message)
    }
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <pre>{result}</pre>
    </div>
  )
}
