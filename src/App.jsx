import { useState } from 'react'
import axios from 'axios'
import { Shield, ShieldAlert, Zap, Terminal, Lock, Unlock } from 'lucide-react'
import './index.css'

function App() {
  const [safeEmail, setSafeEmail] = useState('')
  const [safePassword, setSafePassword] = useState('')
  const [unsafeEmail, setUnsafeEmail] = useState('')
  const [unsafePassword, setUnsafePassword] = useState('')
  
  const [safeResult, setSafeResult] = useState(null)
  const [unsafeResult, setUnsafeResult] = useState(null)
  const [loading, setLoading] = useState({ safe: false, unsafe: false })

  const API_BASE = 'http://localhost:3000'

  const handleSafeLogin = async (e) => {
    e.preventDefault()
    setLoading(prev => ({ ...prev, safe: true }))
    try {
      const response = await axios.post(`${API_BASE}/login-safe`, {
        email: safeEmail,
        password: safePassword
      })
      setSafeResult({ status: 'success', data: response.data })
    } catch (err) {
      setSafeResult({ status: 'error', message: err.response?.data?.message || err.message })
    } finally {
      setLoading(prev => ({ ...prev, safe: false }))
    }
  }

  const handleUnsafeLogin = async (e) => {
    e.preventDefault()
    setLoading(prev => ({ ...prev, unsafe: true }))
    try {
      const response = await axios.post(`${API_BASE}/login-unsafe`, {
        email: unsafeEmail,
        password: unsafePassword
      })
      setUnsafeResult({ status: 'success', data: response.data })
    } catch (err) {
      setUnsafeResult({ status: 'error', message: err.response?.data?.error || err.message })
    } finally {
      setLoading(prev => ({ ...prev, unsafe: false }))
    }
  }

  const fillExploit = (type) => {
    const exploitEmail = "' OR 1=1 --"
    const exploitPass = "anything"
    if (type === 'safe') {
      setSafeEmail(exploitEmail)
      setSafePassword(exploitPass)
    } else {
      setUnsafeEmail(exploitEmail)
      setUnsafePassword(exploitPass)
    }
  }

  const getCurlCommand = (type) => {
    const email = type === 'safe' ? safeEmail : unsafeEmail
    const password = type === 'safe' ? safePassword : unsafePassword
    return `curl -X POST ${API_BASE}/login-${type} \\
  -H "Content-Type: application/json" \\
  -d '{"email":${JSON.stringify(email)},"password":${JSON.stringify(password)}}'`
  }

  const [toast, setToast] = useState({ visible: false, message: '' })

  const showToast = (message) => {
    setToast({ visible: true, message })
    setTimeout(() => setToast({ visible: false, message: '' }), 3000)
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    showToast('Command copied to clipboard')
  }

  const [terminalLines, setTerminalLines] = useState([])
  const [isTerminalVisible, setIsTerminalVisible] = useState(false)

  const simulateTerminal = async (type) => {
    setIsTerminalVisible(true)
    setTerminalLines(['> Initializing terminal...', '> Ready.'])
    
    await new Promise(r => setTimeout(r, 500))
    const cmd = getCurlCommand(type)
    setTerminalLines(prev => [...prev, `> ${cmd}`])
    
    await new Promise(r => setTimeout(r, 800))
    setTerminalLines(prev => [...prev, '> Sending request to http://localhost:3000...'])
    
    await new Promise(r => setTimeout(r, 1200))
    try {
      const response = await axios.post(`${API_BASE}/login-${type}`, {
        email: type === 'safe' ? safeEmail : unsafeEmail,
        password: type === 'safe' ? safePassword : unsafePassword
      })
      setTerminalLines(prev => [...prev, `HTTP/1.1 200 OK`, `Content-Type: application/json`, ``, JSON.stringify(response.data, null, 2)])
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.error || err.message
      setTerminalLines(prev => [...prev, `HTTP/1.1 ${err.response?.status || 500} Error`, ``, `Error: ${errorMsg}`])
    }
    setTerminalLines(prev => [...prev, '> Process completed.'])
  }

  return (
    <div className="app">
      {toast.visible && (
        <div className="toast">
          {toast.message}
        </div>
      )}

      <div className="container">
        {/* SAFE LOGIN CARD */}
        <div className="card">
          <div className="badge safe">secure</div>
          <h2>safe login</h2>
          <p>
            uses <strong>parameterized queries</strong> ($1, $2). input is never executed as code.
          </p>
          
          <form onSubmit={handleSafeLogin}>
            <div className="form-group">
              <label>email</label>
              <input 
                type="text" 
                value={safeEmail} 
                onChange={(e) => setSafeEmail(e.target.value)} 
                placeholder="user@example.com"
              />
            </div>
            <div className="form-group">
              <label>password</label>
              <input 
                type="password" 
                value={safePassword} 
                onChange={(e) => setSafePassword(e.target.value)} 
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={loading.safe}>
              {loading.safe ? 'checking...' : 'login'}
            </button>
            <div className="button-grid">
              <button type="button" className="secondary" onClick={() => fillExploit('safe')}>
                auto-fill eq
              </button>
              <button type="button" className="secondary" onClick={() => copyToClipboard(getCurlCommand('safe'))}>
                copy curl
              </button>
              <button type="button" className="secondary" onClick={() => simulateTerminal('safe')}>
                run curl
              </button>
            </div>
          </form>

          {safeResult && (
            <div className={`result ${safeResult.status}`}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                result:
              </div>
              <pre>{JSON.stringify(safeResult.data || safeResult.message, null, 2)}</pre>
            </div>
          )}
        </div>

        {/* UNSAFE LOGIN CARD */}
        <div className="card">
          <div className="badge unsafe">vulnerable</div>
          <h2>unsafe login</h2>
          <p>
            uses <strong>string interpolation</strong>. user input is directly added to the sql string.
          </p>
          
          <form onSubmit={handleUnsafeLogin}>
            <div className="form-group">
              <label>email</label>
              <input 
                type="text" 
                value={unsafeEmail} 
                onChange={(e) => setUnsafeEmail(e.target.value)} 
                placeholder="user@example.com"
              />
            </div>
            <div className="form-group">
              <label>password</label>
              <input 
                type="password" 
                value={unsafePassword} 
                onChange={(e) => setUnsafePassword(e.target.value)} 
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={loading.unsafe}>
              {loading.unsafe ? 'checking...' : 'login'}
            </button>
            <div className="button-grid">
              <button type="button" className="secondary" onClick={() => fillExploit('unsafe')}>
                auto-fill eq
              </button>
              <button type="button" className="secondary" onClick={() => copyToClipboard(getCurlCommand('unsafe'))}>
                copy curl
              </button>
              <button type="button" className="secondary" onClick={() => simulateTerminal('unsafe')}>
                run curl
              </button>
            </div>
          </form>

          {unsafeResult && (
            <div className={`result ${unsafeResult.status}`}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                backend response:
              </div>
              <pre>{JSON.stringify(unsafeResult.data || unsafeResult.message, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>

      {isTerminalVisible && (
        <div className="terminal-container">
          <div className="terminal-header">
            <span>Terminal Simulation</span>
            <button onClick={() => setIsTerminalVisible(false)} style={{ width: 'auto', padding: '0 8px', margin: 0, background: 'transparent' }}>✕</button>
          </div>
          <div className="terminal-body">
            {terminalLines.map((line, i) => (
              <div key={i} className="terminal-line">{line}</div>
            ))}
            <div className="cursor"></div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
