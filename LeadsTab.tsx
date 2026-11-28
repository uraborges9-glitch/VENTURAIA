'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { TrashIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import {
  adminApi,
  BRAND_LABELS,
  STATUS_LABELS,
  type AdminBrand,
  type AdminLead,
  type LeadStats,
} from './adminApi';

const EMPTY_STATS: LeadStats = { total: 0, comConsentimento: 0, novos: 0, contatados: 0, convertidos: 0 };

export default function LeadsTab() {
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [stats, setStats] = useState<LeadStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [brandFilter, setBrandFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [urls, setUrls] = useState('');
  const [prospectBrand, setProspectBrand] = useState<AdminBrand>('magazine');
  const [prospecting, setProspecting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.listLeads({ brand: brandFilter, status: statusFilter });
      setLeads(data.leads ?? []);
      setStats(data.stats ?? EMPTY_STATS);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao carregar leads.');
    } finally {
      setLoading(false);
    }
  }, [brandFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (
    lead: AdminLead,
    patch: { status?: string; consentWhatsapp?: boolean }
  ) => {
    try {
      await adminApi.updateLead({ id: lead.id, ...patch });
      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? {
                ...l,
                status: patch.status ?? l.status,
                consent_whatsapp: patch.consentWhatsapp ?? l.consent_whatsapp,
              }
            : l
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao atualizar o lead.');
    }
  };

  const remove = async (lead: AdminLead) => {
    if (!window.confirm('Remover este lead da base?')) return;
    try {
      await adminApi.deleteLead(lead.id);
      toast.success('Lead removido.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao remover.');
    }
  };

  const handleProspect = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = urls
      .split(/\s|,|;/)
      .map((u) => u.trim())
      .filter(Boolean);
    if (list.length === 0 || prospecting) return;
    setProspecting(true);
    try {
      const result = await adminApi.prospect(list, prospectBrand);
      toast.success(`${result.found} contato(s) encontrado(s), ${result.saved} novo(s) salvo(s).`);
      setUrls('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha na prospecção.');
    } finally {
      setProspecting(false);
    }
  };

  const statCards = [
    { label: 'Total', value: stats.total },
    { label: 'Com autorização', value: stats.comConsentimento },
    { label: 'Novos', value: stats.novos },
    { label: 'Contatados', value: stats.contatados },
    { label: 'Convertidos', value: stats.convertidos },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleProspect}
        className="rounded-2xl border border-border bg-card p-4 shadow-soft"
      >
        <div className="flex items-center gap-2">
          <MagnifyingGlassIcon className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-foreground">Prospecção em páginas públicas</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Cole até 5 endereços públicos. A Ventura IA extrai WhatsApps e salva como leads sem autorização de
          envio.
        </p>
        <div className="mt-3 flex flex-col gap-2 md:flex-row">
          <textarea
            value={urls}
            onChange={(e) => setUrls(e.target.value)}
            rows={2}
            placeholder="https://site-publico.com.br/contato"
            className="flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Endereços públicos para prospecção"
          />
          <select
            value={prospectBrand}
            onChange={(e) => setProspectBrand(e.target.value as AdminBrand)}
            className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            aria-label="Marca dos contatos"
          >
            {(Object.keys(BRAND_LABELS) as AdminBrand[]).map((b) => (
              <option key={b} value={b}>
                {BRAND_LABELS[b]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={prospecting || !urls.trim()}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
          >
            {prospecting ? 'Buscando...' : 'Prospectar'}
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <h2 className="mr-auto text-base font-extrabold text-foreground">Base de leads</h2>
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
            aria-label="Filtrar por marca"
          >
            <option value="">Todas as marcas</option>
            {(Object.keys(BRAND_LABELS) as AdminBrand[]).map((b) => (
              <option key={b} value={b}>
                {BRAND_LABELS[b]}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {loading && <p className="p-4 text-sm text-muted-foreground">Carregando leads...</p>}
        {!loading && leads.length === 0 && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Nenhum lead encontrado para este filtro.
          </p>
        )}

        <ul className="divide-y divide-border">
          {leads.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">
                  {l.full_name || 'Sem nome'}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {l.whatsapp ? `+${l.whatsapp}` : l.email}
                  {' · '}
                  {BRAND_LABELS[l.brand] ?? l.brand}
                  {' · '}
                  {l.source_type}
                </p>
              </div>

              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  checked={l.consent_whatsapp}
                  onChange={(e) => update(l, { consentWhatsapp: e.target.checked })}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                Autorizou WhatsApp
              </label>

              <select
                value={l.status}
                onChange={(e) => update(l, { status: e.target.value })}
                className="rounded-lg border border-input bg-background px-2 py-1.5 text-xs font-semibold outline-none focus:border-primary"
                aria-label="Status do lead"
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => remove(l)}
                aria-label="Remover lead"
                className="rounded-lg bg-muted p-1.5 text-destructive transition hover:bg-destructive hover:text-destructive-foreground"
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
