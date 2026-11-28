'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PaperAirplaneIcon, ClipboardDocumentIcon, MegaphoneIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminApi, BRAND_LABELS, type AdminBrand, type AdminMode, type CommandMessage } from './adminApi';

interface CommandTabProps {
  onUseAsCampaign: (draft: { message: string; brand: AdminBrand }) => void;
}

const MODES: { id: AdminMode; label: string; hint: string }[] = [
  { id: 'livre', label: 'Livre', hint: 'Qualquer assunto' },
  { id: 'campanha', label: 'Campanha', hint: 'Oferta + mensagem' },
  { id: 'texto', label: 'Texto/Peça', hint: 'Anúncios, legendas' },
  { id: 'juridico', label: 'Jurídico', hint: 'Peças e textos legais' },
];

const EXAMPLES: Record<AdminMode, string> = {
  livre: 'Resuma em 5 tópicos como abordar um cliente que sumiu há 60 dias.',
  campanha:
    'Crie uma campanha para a polo em algodão Pima: de R$ 139 por R$ 89, por tempo limitado, para clientes da Magazine Ventura.',
  texto: 'Escreva 3 legendas para Instagram divulgando o perfume pocket de 15 ml.',
  juridico: 'Redija uma notificação extrajudicial de cobrança para cliente inadimplente.',
};

export default function CommandTab({ onUseAsCampaign }: CommandTabProps) {
  const [brand, setBrand] = useState<AdminBrand>('magazine');
  const [mode, setMode] = useState<AdminMode>('campanha');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<CommandMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async () => {
    const text = prompt.trim();
    if (!text || loading) return;
    const history = messages;
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setPrompt('');
    setLoading(true);
    try {
      const { content } = await adminApi.command({ prompt: text, brand, mode, history });
      setMessages((prev) => [...prev, { role: 'assistant', content }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao falar com a Ventura IA.');
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Texto copiado.');
    } catch {
      toast.error('Não foi possível copiar.');
    }
  };

  return (
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[17rem_1fr]">
      <aside className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-soft">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Marca</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {(Object.keys(BRAND_LABELS) as AdminBrand[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBrand(b)}
                className={`rounded-lg px-3 py-2 text-left text-sm font-semibold transition ${
                  brand === b ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-secondary'
                }`}
              >
                {BRAND_LABELS[b]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Modo</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-lg px-3 py-2 text-left transition ${
                  mode === m.id ? 'bg-rose-deep text-white' : 'bg-muted text-foreground hover:bg-secondary'
                }`}
              >
                <span className="block text-sm font-semibold">{m.label}</span>
                <span className={`block text-xs ${mode === m.id ? 'text-white/70' : 'text-muted-foreground'}`}>
                  {m.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="flex min-h-[28rem] flex-col rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
          {messages.length === 0 && !loading && (
            <div className="mx-auto mt-6 max-w-md rounded-xl bg-muted p-4 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">Comande a Ventura IA</p>
              <p className="mt-1">Acesso livre. Experimente:</p>
              <button
                type="button"
                onClick={() => setPrompt(EXAMPLES[mode])}
                className="mt-3 w-full rounded-lg border border-border bg-card px-3 py-2 text-left text-sm text-foreground transition hover:border-primary"
              >
                {EXAMPLES[mode]}
              </button>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user' ? 'bubble-user text-white' : 'bg-muted text-foreground'
                }`}
              >
                {m.content}
                {m.role === 'assistant' && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={() => copy(m.content)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
                    >
                      <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
                      Copiar
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseAsCampaign({ message: m.content, brand })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                    >
                      <MegaphoneIcon className="h-4 w-4" aria-hidden="true" />
                      Usar em campanha
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                A Ventura IA está escrevendo...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-border p-3">
          <div className="flex items-end gap-2">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              placeholder="Diga à Ventura IA o que criar ou resolver..."
              className="min-h-[3rem] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={send}
              disabled={loading || !prompt.trim()}
              aria-label="Enviar comando"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
            >
              <PaperAirplaneIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
