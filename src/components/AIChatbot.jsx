import React, { useState, useEffect, useRef } from 'react'
import { queryChatbot } from '../services/api'
import { MessageSquare, X, Send, Bot, User } from 'lucide-react'

function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Hello! I'm **Ashana**, your restaurant assistant. I can help recommend dishes, check prices, explain ingredients or spice levels, and guide you through ordering." }
  ])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  // Scroll to bottom on updates
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, loading])

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return

    const userText = inputValue.trim()
    setInputValue('')
    setMessages(prev => [...prev, { role: 'user', text: userText }])
    setLoading(true)

    try {
      const res = await queryChatbot(userText)
      if (res.success) {
        setMessages(prev => [...prev, { role: 'assistant', text: res.response }])
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: "I'm sorry, I'm having trouble connecting right now. Please try again." }])
    } finally {
      setLoading(false)
    }
  }

  // Format simple markdown bold and lists
  const formatText = (text) => {
    return text.split('\n').map((line, lineIdx) => {
      // Replace bold markdown **text** with JSX <strong>
      let formatted = line;
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;

      while ((match = boldRegex.exec(line)) !== null) {
        // text before bold
        if (match.index > lastIndex) {
          parts.push(line.substring(lastIndex, match.index));
        }
        // bold text
        parts.push(<strong key={match.index} className="font-extrabold text-brand-650 dark:text-brand-400">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < line.length) {
        parts.push(line.substring(lastIndex));
      }

      const finalLine = parts.length > 0 ? parts : line;

      // Handle simple bullet lines
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li key={lineIdx} className="ml-4 list-disc mt-1">
            {typeof finalLine === 'string' ? finalLine.replace(/^[-*]\s+/, '') : finalLine}
          </li>
        );
      }

      return <p key={lineIdx} className="mt-1">{finalLine}</p>;
    });
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      
      {/* Chat Window Overlay */}
      {isOpen && (
        <div className="w-[330px] sm:w-[360px] h-[450px] bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-250/30 dark:border-stone-800 flex flex-col overflow-hidden mb-4 animate-scale-in">
          {/* Header */}
          <div className="bg-stone-900 text-white p-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-brand-500 rounded-xl flex items-center justify-center">
                <Bot className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h4 className="font-serif text-sm font-bold tracking-wide">Ashana Kitchen AI</h4>
                <span className="text-[9px] text-emerald-400 font-extrabold uppercase tracking-widest">Chef Assistant • Online</span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-white/10 text-stone-300 hover:text-white transition cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages Body */}
          <div className="flex-grow p-4 overflow-y-auto bg-stone-50 dark:bg-stone-950 space-y-3.5 text-xs">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex gap-2 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`h-6 w-6 rounded-full shrink-0 flex items-center justify-center ${
                  m.role === 'user' ? 'bg-brand-500 text-white' : 'bg-stone-800 text-white'
                }`}>
                  {m.role === 'user' ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>
                
                <div className={`p-3 rounded-2xl leading-relaxed shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-brand-500 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-stone-900 text-stone-850 dark:text-stone-200 rounded-tl-none border dark:border-stone-800'
                }`}>
                  {formatText(m.text)}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex gap-2 max-w-[80%]">
                <div className="h-6 w-6 rounded-full bg-stone-800 text-white shrink-0 flex items-center justify-center">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="p-3 bg-white dark:bg-stone-900 border dark:border-stone-800 rounded-2xl rounded-tl-none text-stone-400">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 bg-stone-400 rounded-full animate-bounce"></span>
                    <span className="h-1.5 w-1.5 bg-stone-400 rounded-full animate-bounce delay-100"></span>
                    <span className="h-1.5 w-1.5 bg-stone-400 rounded-full animate-bounce delay-200"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form 
            onSubmit={handleSendMessage}
            className="p-3 bg-white dark:bg-stone-900 border-t dark:border-stone-800 flex gap-2 items-center shrink-0"
          >
            <input
              type="text"
              placeholder="Ask about menu, hours, spice..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-grow px-3 py-2 text-xs bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 rounded-xl outline-none focus:border-brand-500 transition"
            />
            <button
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="p-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl shadow-md transition disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Trigger floating button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 rounded-full bg-brand-500 hover:bg-brand-600 text-white shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-105 cursor-pointer z-50 animate-pulse-slow"
        title="Chat with Chef AI Assistant"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>

    </div>
  )
}

export default AIChatbot
