import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Info, RotateCcw, Send, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ChatMessage } from '../../types';
import { cn } from '../../lib/utils';
import { api } from '../../store/api';
import { useAppDispatch } from '../../store/hooks';
import PiggyBlockView, { TypingDots } from './PiggyBlocks';
import PiggyWelcome from './PiggyWelcome';
import { FOLLOW_UPS, STARTERS } from './piggyFollowUps';
import { askPiggy, PiggyError } from './askPiggy';

interface AIChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const suggestionKeys = STARTERS.slice(0, 3).map((s) => s.key);

export default function AIChatDrawer({ isOpen, onClose }: AIChatDrawerProps) {
  const { t } = useTranslation('piggy');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const conversationId = useRef<string | null>(null);
  const dispatch = useAppDispatch();
  const lastMessage = messages.at(-1);
  const lastBlock = lastMessage?.blocks?.at(-1);
  const isWelcome = messages.length === 0;
  const lastQuestion = messages.findLast((m) => m.role === 'user')?.text;
  const asksToRegister =
    lastMessage?.role === 'assistant' &&
    !lastMessage.isError &&
    (lastMessage.text.includes('¿Lo registro') || /should i record|want me to record|shall i record/i.test(lastMessage.text));
  const confirmChips = [t('drawer.confirmYes'), t('drawer.confirmNo')];
  const chips = asksToRegister
    ? confirmChips
    : ((lastBlock && FOLLOW_UPS[lastBlock.type]) ?? suggestionKeys)
        .map((key) => t(key))
        .filter((q) => q !== lastQuestion);

  const resetChat = () => {
    if (typing) return;
    conversationId.current = null;
    setMessages([]);
    setInput('');
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Al abrir, el foco entra al chat; al cerrar, regresa a donde estaba.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    return () => opener?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing, isOpen]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setMessages((m) => [...m, { id: `u${Date.now()}`, role: 'user', text: clean }]);
    setInput('');
    setTyping(true);
    // El botón que se tocó desaparece: sin esto, el foco del teclado se pierde.
    if (document.activeElement !== inputRef.current) logRef.current?.focus({ preventScroll: true });
    try {
      const reply = await askPiggy(clean, conversationId.current);
      conversationId.current = reply.conversationId;
      setMessages((m) => [
        ...m,
        { id: `a${Date.now()}`, role: 'assistant', text: reply.content, blocks: reply.blocks },
      ]);
      // Piggy pudo registrar un gasto o ingreso: las pantallas vuelven a pedir movimientos y saldos.
      dispatch(api.util.invalidateTags(['Finance']));
    } catch (error) {
      const text = error instanceof PiggyError ? error.message : t('drawer.genericError');
      setMessages((m) => [...m, { id: `e${Date.now()}`, role: 'assistant', text, isError: true }]);
    } finally {
      setTyping(false);
    }
  };

  /** Escape cierra el chat y Tab da la vuelta sin salirse de él. */
  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') onClose();
    if (e.key !== 'Tab') return;
    const stops = e.currentTarget.querySelectorAll<HTMLElement>('a[href], button:enabled, input, [tabindex="0"]');
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    if (e.shiftKey ? active === first || active === e.currentTarget : active === last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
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
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('drawer.ariaLabel')}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl outline-none transition-transform lg:max-w-2xl duration-300',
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
              <p className="text-sm font-bold text-[#202B33]">{t('drawer.title')}</p>
              <p className="text-xs text-emerald-600 flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                {t('drawer.status')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={resetChat}
              disabled={typing}
              aria-label={t('drawer.refreshAriaLabel')}
              title={t('drawer.refreshTitle')}
              className="rounded-xl p-1.5 text-[#778089] hover:bg-slate-100 hover:text-[#202B33] transition cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4 stroke-[1.75]" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('drawer.closeAriaLabel')}
              className="rounded-xl p-1.5 text-[#778089] hover:bg-slate-100 hover:text-[#202B33] transition cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {/* Historial de conversación */}
        <div
          ref={logRef}
          role="log"
          aria-label={t('drawer.logAriaLabel')}
          tabIndex={0}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAF9F6]/60 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DDE8E2]"
        >
          {isWelcome && <PiggyWelcome onAsk={send} />}
          {messages.map((m) => (
            <div key={m.id} className="space-y-3">
              <div className={cn('flex items-end gap-2.5', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                {m.role === 'assistant' && (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#EBE7E0] bg-white">
                    <img src="/piggy.png" alt="" className="h-full w-full object-contain" />
                  </span>
                )}
                <div
                  className={cn(
                    'max-w-[80%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs',
                    m.role === 'user'
                      ? 'bg-[#202B33] text-white rounded-br-sm'
                      : m.isError
                        ? 'bg-red-50 border border-red-200 text-red-800 rounded-bl-sm'
                        : 'bg-white border border-[#EBE7E0] text-[#202B33] rounded-bl-sm',
                  )}
                >
                  {m.text}
                </div>
              </div>
              {m.blocks?.map((block, i) => (
                <PiggyBlockView key={i} block={block} onNavigate={onClose} />
              ))}
            </div>
          ))}
          {typing && (
            <div className="flex items-end gap-2.5">
              <div className="rounded-2xl rounded-bl-sm bg-white border border-[#EBE7E0] px-4 py-2.5 text-xs text-[#778089] shadow-2xs">
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Preguntas rápidas e Input */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 space-y-3">
          {!isWelcome && !typing && (
            <div className="flex flex-wrap gap-1.5">
              {chips.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full border border-[#EBE7E0] bg-[#FAF9F6] px-3 py-1 text-[11px] font-medium text-[#535F68] hover:bg-[#E8EBED] hover:text-[#202B33] transition cursor-pointer"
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
              ref={inputRef}
              type="text"
              aria-label={t('drawer.inputAriaLabel')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('drawer.inputPlaceholder')}
              className="flex-1 h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#202B33] placeholder:text-slate-400 outline-none focus:border-[#202B33] focus:ring-1 focus:ring-[#202B33] transition"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label={t('drawer.sendAriaLabel')}
              className="h-10 w-10 rounded-xl bg-[#202B33] hover:bg-[#141A29] text-white flex items-center justify-center shrink-0 transition cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4 stroke-[1.75]" />
            </button>
          </form>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#778089] pt-0.5">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-400 stroke-[1.75]" />
            <span>{t('drawer.disclaimer')}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

