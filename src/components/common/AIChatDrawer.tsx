import { useEffect, useRef, useState } from 'react';
import { CreditCard, Info, PiggyBank, PieChart, Send, TrendingUp, X, type LucideIcon } from 'lucide-react';
import type { ChatMessage } from '../../types';
import { cn } from '../../lib/utils';
import { askPiggy, PiggyError } from './askPiggy';
import PiggyBlocks from './PiggyBlocks';
import { getFollowUps } from './piggyFollowUps';

interface AIChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const welcomeCards: { text: string; icon: LucideIcon }[] = [
  { text: '¿Cuánto puedo ahorrar este mes?', icon: PiggyBank },
  { text: 'Resume mis gastos por categoría', icon: PieChart },
  { text: '¿Qué tarjeta vence primero?', icon: CreditCard },
  { text: '¿Cómo ha crecido mi patrimonio?', icon: TrendingUp },
];

export default function AIChatDrawer({ isOpen, onClose }: AIChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const conversationId = useRef<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const showWelcome = !messages.some((m) => m.role === 'user');
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant' && !m.isError);
  const followUps = getFollowUps(lastAssistant?.blocks);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing, isOpen]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setMessages((m) => [...m, { id: `u${Date.now()}`, role: 'user', text: clean }]);
    setInput('');
    setTyping(true);
    try {
      const reply = await askPiggy(clean, conversationId.current);
      conversationId.current = reply.conversationId;
      setMessages((m) => [
        ...m,
        { id: `a${Date.now()}`, role: 'assistant', text: reply.content, blocks: reply.blocks },
      ]);
    } catch (err) {
      const msg =
        err instanceof PiggyError ? err.message : 'Algo salió mal. Inténtalo de nuevo en un momento.';
      setMessages((m) => [...m, { id: `e${Date.now()}`, role: 'assistant', text: msg, isError: true }]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className={cn('fixed inset-0 z-50', isOpen ? 'visible' : 'invisible')} aria-hidden={!isOpen}>
      <div
        onClick={onClose}
        className={cn(
          'absolute inset-0 bg-zinc-900/30 backdrop-blur-sm transition-opacity',
          isOpen ? 'opacity-100' : 'opacity-0',
        )}
      />
      <aside
        role="dialog"
        aria-label="Asistente Piggy"
        className={cn(
          'absolute right-0 top-0 flex h-full w-full max-w-md lg:max-w-2xl flex-col bg-white shadow-2xl transition-transform duration-300',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
              <img src="/piggy.png" alt="Piggy" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#202B33]">Asistente Piggy</p>
              <p className="text-xs text-emerald-600 flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                En línea
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Asistente Piggy"
            className="rounded-xl p-1.5 text-[#778089] hover:bg-slate-100 hover:text-[#202B33] transition cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Historial de conversación */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#F7F6F2]">
          {showWelcome && (
            <div className="flex min-h-full flex-col items-center justify-center py-4 text-center">
              <img src="/piggy.png" alt="" className="h-28 w-28 object-contain sm:h-36 sm:w-36" />
              <h2 className="mt-3 text-xl font-bold text-[#202B33]">¡Hola! Soy Piggy</h2>
              <p className="mt-1 max-w-xs text-sm text-[#64748B]">
                Puedo ayudarte a entender tus gastos, presupuestos, tarjetas y patrimonio.
              </p>
              <div className="mt-5 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {welcomeCards.map(({ text, icon: Icon }) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => send(text)}
                    disabled={typing}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#EBE7E0] bg-white p-3 text-left text-sm font-medium text-[#202B33] shadow-2xs transition hover:-translate-y-0.5 hover:border-[#315B50] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315B50] disabled:opacity-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DDE8E2] text-[#315B50]">
                      <Icon className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    </span>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={cn('flex flex-col gap-2.5', m.role === 'user' ? 'items-end' : 'items-start')}
            >
              <div
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs',
                  m.role === 'user'
                    ? 'bg-[#202B33] text-white rounded-br-sm'
                    : m.isError
                      ? 'bg-red-50 border border-red-200 text-red-800 rounded-bl-sm'
                      : 'bg-white border border-[#EBE7E0] text-[#202B33] rounded-bl-sm',
                )}
              >
                {m.text}
              </div>
              {m.blocks && m.blocks.length > 0 && <PiggyBlocks blocks={m.blocks} />}
            </div>
          ))}
          {typing && (
            <div className="flex items-end gap-2.5" role="status">
              <div className="rounded-2xl rounded-bl-sm bg-white border border-[#EBE7E0] px-4 py-2.5 text-xs text-[#64748B] shadow-2xs">
                Piggy está escribiendo...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Preguntas rápidas e Input */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 space-y-3">
          {!showWelcome && (
            <div className="flex flex-wrap gap-1.5">
              {followUps.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={typing}
                  className="rounded-full border border-[#EBE7E0] bg-[#F7F6F2] px-3 py-1 text-[11px] font-medium text-[#535F68] hover:bg-[#DDE8E2] hover:text-[#315B50] transition cursor-pointer disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#315B50]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu pregunta..."
              aria-label="Escribe tu pregunta"
              className="flex-1 min-w-0 h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#202B33] placeholder:text-slate-400 outline-none focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33] transition"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Enviar mensaje"
              className="h-10 w-10 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white flex items-center justify-center shrink-0 transition cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4 stroke-[1.75]" />
            </button>
          </form>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#778089] pt-0.5">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-400 stroke-[1.75]" />
            <span>El chatbot es una IA y puede equivocarse</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
