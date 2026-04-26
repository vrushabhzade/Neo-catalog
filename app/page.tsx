'use client'
import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { 
  Search, 
  Users, 
  GitBranch, 
  FileText, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check,
  Database,
  ExternalLink,
  ChevronRight,
  Layout,
  ShieldCheck,
  BookOpen
} from 'lucide-react'

type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  model?: string
  toolsUsed?: string[]
  task?: string
}

const EXAMPLE_QUERIES = [
  { icon: <Search size={16} />, text: 'Search for sales tables' },
  { icon: <Layout size={16} />, text: 'Show schema for staging.orders' },
  { icon: <GitBranch size={16} />, text: 'Get lineage for the sales.orders table' },
  { icon: <ShieldCheck size={16} />, text: 'Check DQ status for dim_users' },
  { icon: <Users size={16} />, text: 'Who is the owner of the customer table?' },
  { icon: <BookOpen size={16} />, text: 'Define the term "Revenue" in glossary' },
]


export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saveToNotion, setSaveToNotion] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text?: string) {
    const userText = text ?? input.trim()
    if (!userText || loading) return
    setInput('')

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage: userText,
          history,
          saveToNotion,
        }),
      })
      const data = await res.json()

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.answer,
        model: data.model,
        toolsUsed: data.toolsUsed,
        task: data.task,
      }
      setMessages(prev => [...prev, aiMsg])
      if (data.history) setHistory(data.history)
    } catch {
      setMessages(prev => [...prev, {
        id: 'err',
        role: 'assistant',
        content: 'Error — check your connection and GEMINI_API_KEY.',
      }])
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="flex flex-col h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-emerald-500/30 overflow-hidden">
      {/* Premium Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-blue-500/10 blur-[100px] rounded-full" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-slate-800/50 bg-slate-900/50 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Database className="text-white" size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Neo Catalog
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-emerald-500 font-bold flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
              Intelligence Engine
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <label className="group flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer hover:text-emerald-400 transition-colors bg-slate-800/50 px-3 py-1.5 rounded-full border border-slate-700/50">
            <input
              type="checkbox"
              checked={saveToNotion}
              onChange={e => setSaveToNotion(e.target.checked)}
              className="w-3 h-3 rounded border-slate-700 bg-slate-900 checked:bg-emerald-500 text-emerald-500 focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
            />
            <span className="font-medium tracking-tight">SYNC TO NOTION</span>
          </label>
          <div className="h-4 w-px bg-slate-800" />
          <button className="p-2 text-slate-400 hover:text-white transition-colors">
            <ExternalLink size={16} />
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto w-full space-y-8 pb-12">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  OpenMetadata Integrated
                </div>
                <h2 className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-[1.1]">
                  Explore your data <br />
                  <span className="text-slate-500">with intelligence.</span>
                </h2>
                <p className="text-slate-400 max-w-md mx-auto text-[15px] leading-relaxed">
                  Discover assets, analyze lineage, and monitor data quality across your entire ecosystem.
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl px-4">
                {EXAMPLE_QUERIES.map(q => (
                  <button
                    key={q.text}
                    onClick={() => sendMessage(q.text)}
                    className="group relative flex items-center gap-3 text-left p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50 hover:border-emerald-500/50 hover:bg-slate-800/60 transition-all duration-300 backdrop-blur-sm shadow-xl"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-all">
                      {q.icon}
                    </div>
                    <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">{q.text}</span>
                    <ChevronRight size={14} className="ml-auto text-slate-600 group-hover:text-emerald-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in duration-300`}>
              {msg.role === 'assistant' && (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/10 flex-shrink-0">
                  <Database size={16} className="text-white" strokeWidth={2.5} />
                </div>
              )}
              
              <div className={`group relative max-w-[85%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                <div className={`relative px-5 py-4 rounded-2xl text-[14.5px] leading-relaxed shadow-xl ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white selection:bg-emerald-400 font-medium'
                    : 'bg-slate-900/80 border border-slate-800/50 text-slate-200 backdrop-blur-md prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-slate-950/50 prose-pre:border prose-pre:border-slate-800'
                }`}>
                  {msg.role === 'assistant' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  ) : (
                    msg.content
                  )}
                  
                  {msg.role === 'assistant' && (
                    <button 
                      onClick={() => copyToClipboard(msg.content, msg.id)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50 text-slate-400 opacity-0 group-hover:opacity-100 transition-all hover:text-white hover:bg-slate-700"
                    >
                      {copiedId === msg.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    </button>
                  )}
                </div>
                
                {msg.role === 'assistant' && (msg.model || msg.toolsUsed?.length) && (
                  <div className="flex items-center gap-2 mt-2.5 flex-wrap px-1">
                    {msg.model && (
                      <span className="text-[9px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/50 font-bold uppercase tracking-wider">
                        {msg.model.replace('gemini-', '').toUpperCase()}
                      </span>
                    )}
                    {msg.toolsUsed?.map(t => (
                      <span key={t} className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle2 size={8} /> {t}
                      </span>
                    ))}
                    {saveToNotion && (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <div className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Synced to Notion</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center border border-slate-700/50 text-slate-400 text-xs font-bold flex-shrink-0 uppercase">
                  U
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-4">
              <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-500">
                <Database size={16} className="animate-pulse" />
              </div>
              <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl px-6 py-4 flex gap-2 items-center">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
                </div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-2">Analyzing Catalog...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} className="h-4" />
        </div>
      </main>

      {/* Input Section */}
      <div className="relative z-10 p-6 bg-gradient-to-t from-[#0f172a] via-[#0f172a] to-transparent">
        <div className="max-w-4xl mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
          <div className="relative flex gap-3 p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl transition-all group-focus-within:border-emerald-500/50">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Query catalog, lineage or analyze DQ checks..."
              className="flex-1 bg-transparent border-none px-5 py-3 text-[15px] text-white focus:ring-0 placeholder:text-slate-600 font-medium"
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800/50 disabled:text-slate-600 text-white rounded-xl text-sm font-bold transition-all duration-200 flex items-center gap-2 active:scale-95 shadow-lg shadow-emerald-900/20"
            >
              <Send size={16} strokeWidth={2.5} />
              <span>{loading ? 'Thinking' : 'Send'}</span>
            </button>
          </div>
          <div className="flex justify-center gap-6 mt-4">
             <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] flex items-center gap-2">
                <GitBranch size={10} /> Lineage Aware
             </p>
             <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] flex items-center gap-2">
                <CheckCircle2 size={10} /> DQ Monitored
             </p>
             <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] flex items-center gap-2">
                <Users size={10} /> Governance Ready
             </p>
          </div>
        </div>
      </div>
      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  )
}
