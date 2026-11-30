import { useEffect, useRef, useState } from 'react';
import { Info, Send, Sparkles, Trash2, Zap } from 'lucide-react';
import { askAdvisor } from '../services/advisorService';
import getErrorMessage from '../utils/getErrorMessage';
import PageHeader from '../components/PageHeader';
import Alert from '../components/alert';

const SUGGESTIONS = [
  'Which product is most profitable?',
  'Where am I spending the most?',
  'Which products should I restock?',
  'How much profit did I make this month?',
  'Compare this month with last month',
  'Which products lose money?',
];

export default function Advisor() {
  const [messages, setMessages] = useState([]); // { role, text, source?, canAskAi?, question? }
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const [facts, setFacts] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, thinking, error]);

  const ask = async (question, useAi) => {
    const history = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setError('');
    setFacts([]);
    setThinking(true);

    try {
      const data = await askAdvisor(question, history, useAi);
      setMessages((list) => [
        ...list,
        {
          role: 'assistant',
          text: data.answer,
          source: data.source,
          canAskAi: Boolean(data.canAskAi),
          question,
        },
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
      setFacts(err.response?.data?.facts || []);
    } finally {
      setThinking(false);
    }
  };

  const send = (raw) => {
    const question = raw.trim();
    if (question.length < 2 || thinking) return;
    setMessages((list) => [...list, { role: 'user', text: question }]);
    setInput('');
    ask(question, false);
  };

  const askAi = (index) => {
    if (thinking) return;
    const { question } = messages[index];
    setMessages((list) => list.map((m, i) => (i === index ? { ...m, canAskAi: false } : m)));
    ask(question, true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  // Enter sends. Shift + Enter adds a new line.
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
    setFacts([]);
  };

  return (
    <>
      <PageHeader
        title="AI Advisor"
        subtitle="Ask about your sales, profit, spending and stock."
        action={
          messages.length > 0 && (
            <button className="btn-soft flex items-center gap-2 text-sm" onClick={clearChat}>
              <Trash2 size={16} /> Clear chat
            </button>
          )
        }
      />

      <div className="neu-inset px-4 py-3 text-sm flex gap-3 mb-5">
        <Info size={18} className="text-violet-600 shrink-0 mt-0.5" />
        <p>
          Answers use only the data you have saved in Bloom Her. If something is missing, I will say so instead
          of guessing.
        </p>
      </div>

      <div className="neu flex flex-col">
        {/* Conversation */}
        <div className="p-5 space-y-4 overflow-y-auto min-h-[45vh] max-h-[60vh]" aria-live="polite">
          {messages.length === 0 && !thinking && (
            <div className="flex flex-col items-center text-center py-8">
              <div className="neu-icon mb-4">
                <Sparkles size={22} />
              </div>
              <h3 className="font-semibold">Ask me about your business</h3>
              <p className="text-sm text-muted mt-1 max-w-sm">
                Tap a question for an instant answer, or type your own in English or Roman Urdu.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    className="btn-soft text-sm px-3.5 py-2"
                    onClick={() => send(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) =>
            message.role === 'user' ? (
              <div
                key={index}
                className="ml-auto max-w-[85%] rounded-2xl px-4 py-2.5 text-sm text-white bg-linear-to-br from-violet-500 to-pink-400 whitespace-pre-wrap"
              >
                {message.text}
              </div>
            ) : (
              <div key={index} className="mr-auto max-w-[85%] space-y-2">
                <div className="neu-inset rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap">
                  {message.text}
                </div>

                {message.source === 'instant' && (
                  <p className="text-xs text-muted ml-2 flex items-center gap-1">
                    <Zap size={12} /> Instant answer from your saved data
                  </p>
                )}
                {message.source === 'ai' && (
                  <p className="text-xs text-muted ml-2 flex items-center gap-1">
                    <Sparkles size={12} /> Answered by AI using your saved data
                  </p>
                )}

                {message.canAskAi && (
                  <button
                    className="btn-soft text-sm px-3.5 py-2 flex items-center gap-2"
                    onClick={() => askAi(index)}
                    disabled={thinking}
                  >
                    <Sparkles size={14} /> Ask the AI instead
                  </button>
                )}
              </div>
            )
          )}

          {thinking && (
            <div className="neu-inset mr-auto rounded-2xl px-4 py-3 text-sm text-muted flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
              <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse [animation-delay:150ms]" />
              <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse [animation-delay:300ms]" />
              <span className="ml-1">Looking at your numbers...</span>
            </div>
          )}

          {error && (
            <div className="space-y-3">
              <Alert>{error}</Alert>
              {facts.length > 0 && (
                <div className="neu-inset px-4 py-3 text-sm">
                  <p className="font-medium">What I can tell you without the AI</p>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    {facts.map((fact, index) => (
                      <li key={index}>{fact}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Message box */}
        <form onSubmit={handleSubmit} className="p-4 flex items-end gap-3 border-t border-white/70">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={500}
            placeholder="Ask a question about your business..."
            aria-label="Your question"
            className="neu-input resize-none"
          />
          <button
            type="submit"
            className="btn-primary flex items-center gap-2 shrink-0"
            disabled={thinking || input.trim().length < 2}
          >
            <Send size={16} />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </>
  );
}