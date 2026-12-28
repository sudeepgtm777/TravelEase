'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/axios';

interface Message {
  sender: 'user' | 'bot';
  text: string;
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [messages, open]);

  const addMessage = (message: Message) =>
    setMessages((current) => [...current, message]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    addMessage({ sender: 'user', text });
    setDraft('');
    try {
      const { data } = await api.post<{ reply: string }>(
        '/chat/chatbotresponse',
        { message: text },
      );
      addMessage({ sender: 'bot', text: data.reply });
    } catch {
      addMessage({
        sender: 'bot',
        text: 'Sorry, there was an error. Please try again later.',
      });
    }
  };

  return (
    <>
      <button
        type="button"
        id="chat-toggle-button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close ❌' : 'Chat 💬'}
      </button>

      {open && (
        <div id="chatbot-container">
          <div id="chatbot">
            <div id="chat-header">
              Chat with us 💬
              <button
                type="button"
                id="chat-close"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
              >
                ✖
              </button>
            </div>
            <div id="chat-body" ref={bodyRef}>
              <div className="chat-messages" aria-live="polite">
                {messages.map((message, index) => (
                  <div key={index} className={`message ${message.sender}`}>
                    {message.text}
                  </div>
                ))}
              </div>
            </div>
            <form id="chat-input" onSubmit={send}>
              <input
                type="text"
                aria-label="Your message"
                placeholder="Type your message..."
                autoComplete="off"
                maxLength={500}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              <button type="submit">Send</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
