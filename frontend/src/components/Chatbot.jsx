import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { MessageSquare, X, Send, Bot, User, Sparkles, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "👋 Namaste! I am the JanSamadhan AI Assistant. I can help you file complaints, list departments, or track your grievance. Try asking: 'How do I track my complaint?' or type 'status JS-1'.", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { sendChatbotMsg } = useApp();
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!textToSend) setInput('');
    setMessages(prev => [...prev, { id: Date.now(), text, sender: 'user' }]);
    setIsTyping(true);

    // Call chatbot endpoint
    const response = await sendChatbotMsg(text);
    
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          text: response.success ? response.reply : "I'm having trouble connecting to my service right now. Please try again later.",
          sender: 'bot'
        }
      ]);
    }, 600);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  const suggestions = [
    "How to submit a grievance?",
    "What departments?",
    "Status of JS-1",
    "How does the AI work?"
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="w-80 md:w-96 h-[500px] bg-nature-cream dark:bg-nature-moss rounded-3xl shadow-2xl border border-nature-cream-dark dark:border-nature-moss-light/45 flex flex-col overflow-hidden mb-4"
          >
            {/* Chatbot Header */}
            <div className="bg-gradient-to-r from-gov-purple to-gov-blue p-4 text-white flex items-center justify-between shadow-md">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-white/10 rounded-lg">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm flex items-center">
                    JanSamadhan AI Helpdesk
                    <Sparkles className="w-3.5 h-3.5 ml-1 text-gov-orange animate-bounce" />
                  </h3>
                  <div className="flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                    <span className="text-[10px] text-indigo-100 font-semibold">Live Assistant</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-white/10 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conversation Window */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-nature-cream-light dark:bg-nature-moss-dark/40">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex items-start space-x-2 max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                    <div className={`p-1.5 rounded-lg text-white ${msg.sender === 'user' ? 'bg-gov-orange' : 'bg-gov-purple/10 dark:bg-gov-purple/20 text-gov-purple'}`}>
                      {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-gov-purple" />}
                    </div>
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                        msg.sender === 'user'
                          ? 'bg-gov-purple text-white rounded-tr-none'
                          : 'bg-white dark:bg-nature-moss-light border border-nature-cream-dark/50 dark:border-nature-moss-light/35 text-slate-700 dark:text-slate-200 rounded-tl-none shadow-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex items-start space-x-2">
                    <div className="p-1.5 rounded-lg bg-gov-purple/10 dark:bg-gov-purple/20">
                      <Bot className="w-3.5 h-3.5 text-gov-purple" />
                    </div>
                    <div className="p-3 bg-white dark:bg-nature-moss-light rounded-2xl rounded-tl-none border border-nature-cream-dark/50 dark:border-nature-moss-light/35 shadow-sm flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce delay-150"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce delay-300"></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggestion Chips */}
            <div className="px-4 py-2.5 bg-nature-cream-light dark:bg-nature-moss border-t border-nature-cream-dark/40 dark:border-nature-moss-light/30 flex items-center space-x-2 overflow-x-auto whitespace-nowrap">
              <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {suggestions.map((sug, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(sug)}
                  className="px-3 py-1 text-[10px] font-semibold bg-white dark:bg-nature-moss-light hover:bg-slate-50 dark:hover:bg-nature-moss text-slate-600 dark:text-slate-300 rounded-full border border-nature-cream-dark dark:border-nature-moss-light/50 transition shrink-0"
                >
                  {sug}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-3.5 border-t border-nature-cream-dark/45 dark:border-nature-moss-light/30 bg-white dark:bg-nature-moss flex items-center space-x-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask about your complaint status..."
                className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-nature-cream-light dark:bg-nature-moss focus:outline-none border border-nature-cream-dark/50 dark:border-nature-moss-light/35 focus:border-gov-purple dark:focus:border-gov-purple transition"
              />
              <button
                onClick={() => handleSend()}
                className="p-2.5 rounded-xl bg-gov-purple hover:bg-gov-purple-dark text-white shadow-md shadow-emerald-500/10 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Circle Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-4 bg-gradient-to-tr from-gov-purple to-gov-blue hover:scale-105 active:scale-95 text-white rounded-full shadow-2xl shadow-emerald-500/20 flex items-center justify-center transition duration-200 relative group"
        id="chatbot-trigger-btn"
      >
        <MessageSquare className="w-6 h-6" />
        <span className="absolute right-0 top-0 w-3 h-3 bg-gov-orange rounded-full border-2 border-white animate-ping"></span>
        <span className="absolute right-0 top-0 w-3 h-3 bg-gov-orange rounded-full border-2 border-white"></span>
      </button>
    </div>
  );
}
