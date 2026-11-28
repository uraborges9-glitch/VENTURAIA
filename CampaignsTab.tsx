'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { TrashIcon, PaperAirplaneIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import {
  adminApi,
  BRAND_LABELS,
  STATUS_LABELS,
  type AdminBrand,
  type AdminCampaign,
  type AdminDispatch,
} from './adminApi';

interface CampaignsTabProps {
  draft: { message: string; brand: AdminBrand } | null;
  onDraftConsumed: () => void;
}

const CAMPAIGN_STATUS: Record<string, string> = {
  rascunho: 'Rascunho',
  em_disparo: 'Em disparo',
  concluida: 'Concluída',
};

function waLink(phone: string | null, message: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export default function CampaignsTab({ draft, onDraftConsumed }: CampaignsTabProps) {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState<AdminBrand>('magazine');
  const [offer, setOffer] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [dispatches, setDispatches] = useState<AdminDispatch[]>([]);
  const [dispatchLoading, setDispatchLoading] = useState(false);

  const loadCampaigns = useCallback(async () => {
    try {
      const { campaigns: list } = await adminApi.listCampaigns();
      setCampaigns(list ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao carregar campanhas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    if (draft) {
      setMessage(draft.message);
      setBrand(draft.brand);
      onDraftConsumed();
      toast.success('Texto levado para a nova campanha.');
    }
  }, [draft, onDraftConsumed]);

  const loadDispatches = useCallback(async (campaignId: string) => {
    setDispatchLoading(true);
    try {
      const { dispatches: list } = await adminApi.listDispatches(campaignId);
      setDispatches(list ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao carregar disparos.');
    } finally {
      setDispatchLoading(false);
    }
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await adminApi.saveCampaign({ title, brand, message, offerSummary: offer });
      toast.success('Campanha salva.');
      setTitle('');
      setOffer('');
      setMessage('');
      await loadCampaigns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao salvar campanha.');
    } finally {
      setSaving(false);
    }
  };

  const handleQueue = async (campaign: AdminCampaign) => {
    try {
      const { queued } = await adminApi.queueDispatch(campaign.id, audience || null);
      if (queued === 0) {
        toast('Nenhum contato elegível: só entram leads com autorização de WhatsApp.', { icon: 'ℹ️' });
      } else {
        toast.success(`${queued} contato(s) na fila de disparo.`);
      }
      await loadCampaigns();
      setOpenId(campaign.id);
      await loadDispatches(campaign.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao montar a fila.');
    }
  };

  const handleOpen = async (campaign: AdminCampaign) => {
    if (openId === campaign.id) {
      setOpenId(null);
      return;
    }
    setOpenId(campaign.id);
    await loadDispatches(campaign.id);
  };

  const handleMark = async (dispatch: AdminDispatch, status: 'enviado' | 'falhou' | 'pendente') => {
    try {
      await adminApi.markDispatch(dispatch.id, status);
      await Promise.all([loadDispatches(dispatch.campaign_id), loadCampaigns()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao atualizar o disparo.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remover esta campanha e seus disparos?')) return;
    try {
      await adminApi.deleteCampaign(id);
      toast.success('Campanha removida.');
      if (openId === id) setOpenId(null);
      await loadCampaigns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao remover.');
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
      <form onSubmit={handleSave} className="h-fit space-y-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
        <h2 className="text-base font-extrabold text-foreground">Nova campanha</h2>

        <div>
          <label htmlFor="camp-title" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Título
          </label>
          <input
            id="camp-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Polo Pima — oferta relâmpago"
            className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label htmlFor="camp-brand" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Marca
          </label>
          <select
            id="camp-brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value as AdminBrand)}
            className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          >
            {(Object.keys(BRAND_LABELS) as AdminBrand[]).map((b) => (
              <option key={b} value={b}>
                {BRAND_LABELS[b]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="camp-offer" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Resumo da oferta
          </label>
          <input
            id="camp-offer"
            value={offer}
            onChange={(e) => setOffer(e.target.value)}
            placeholder="De R$ 139 por R$ 89"
            className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label htmlFor="camp-message" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Mensagem de WhatsApp
          </label>
          <textarea
            id="camp-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            rows={7}
            placeholder="Cole aqui o texto gerado pela Ventura IA ou escreva a sua mensagem."
            className="mt-1.5 w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !title.trim() || !message.trim()}
          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
        >
          {saving ? 'Salvando...' : 'Salvar campanha'}
        </button>
      </form>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
          <div>
            <h2 className="text-base font-extrabold text-foreground">Campanhas e disparos</h2>
            <p className="text-xs text-muted-foreground">
              A fila inclui apenas leads da mesma marca com autorização de WhatsApp.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="audience" className="text-xs font-semibold text-muted-foreground">
              Público
            </label>
            <select
              id="audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
            >
              <option value="">Todos os status</option>
              <option value="novo">Somente novos</option>
              <option value="contatado">Somente contatados</option>
              <option value="convertido">Somente convertidos</option>
            </select>
          </div>
        </div>

        {loading && <p className="p-4 text-sm text-muted-foreground">Carregando campanhas...</p>}
        {!loading && campaigns.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma campanha ainda. Gere um texto no Comando IA e use em campanha.
          </div>
        )}

        {campaigns.map((c) => {
          const isOpen = openId === c.id;
          return (
            <article key={c.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-foreground">{c.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {BRAND_LABELS[c.brand] ?? c.brand}
                    {c.offer_summary ? ` · ${c.offer_summary}` : ''}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">
                  {CAMPAIGN_STATUS[c.status] ?? c.status}
                </span>
              </div>

              <p className="mt-3 line-clamp-3 whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs text-foreground">
                {c.message}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {Number(c.sent_dispatches)}/{Number(c.total_dispatches)} enviados
                </span>
                <div className="ml-auto flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleQueue(c)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition hover:brightness-110"
                  >
                    <PaperAirplaneIcon className="h-4 w-4" aria-hidden="true" />
                    Montar fila
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpen(c)}
                    className="rounded-lg bg-muted px-3 py-1.5 text-xs font-bold text-foreground transition hover:bg-secondary"
                  >
                    {isOpen ? 'Ocultar disparos' : 'Ver disparos'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label="Remover campanha"
                    className="rounded-lg bg-muted p-1.5 text-destructive transition hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <TrashIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 border-t border-border pt-3">
                  {dispatchLoading && <p className="text-xs text-muted-foreground">Carregando disparos...</p>}
                  {!dispatchLoading && dispatches.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Fila vazia. Nenhum lead elegível (marca igual e com autorização de WhatsApp).
                    </p>
                  )}
                  <ul className="max-h-72 space-y-2 overflow-y-auto scrollbar-thin">
                    {dispatches.map((d) => (
                      <li
                        key={d.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-foreground">+{d.whatsapp}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              d.status === 'enviado'
                                ? 'bg-success text-success-foreground'
                                : d.status === 'falhou' ?'bg-destructive text-destructive-foreground' :'bg-warning text-warning-foreground'
                            }`}
                          >
                            {d.status}
                          </span>
                          <a
                            href={waLink(d.whatsapp, d.message)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-1 text-[11px] font-bold text-foreground hover:bg-secondary"
                          >
                            Abrir
                            <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          {d.status !== 'enviado' && (
                            <button
                              type="button"
                              onClick={() => handleMark(d, 'enviado')}
                              className="rounded-md bg-success px-2 py-1 text-[11px] font-bold text-success-foreground"
                            >
                              Enviado
                            </button>
                          )}
                          {d.status === 'pendente' && (
                            <button
                              type="button"
                              onClick={() => handleMark(d, 'falhou')}
                              className="rounded-md bg-muted-foreground/20 px-2 py-1 text-[11px] font-bold text-foreground"
                            >
                              Falhou
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
        <p className="px-1 text-[11px] text-muted-foreground">
          Estágio: {STATUS_LABELS.novo} → {STATUS_LABELS.contatado} → {STATUS_LABELS.convertido}. Ao marcar
          “Enviado”, o lead passa automaticamente para “Contatado”.
        </p>
      </section>
    </div>
  );
}
