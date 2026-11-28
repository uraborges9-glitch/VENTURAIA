'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardDocumentIcon, CheckIcon, ArrowPathIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminApi, type AdminAvatar } from './adminApi';

type Ownership = 'private' | 'public';

const OWNERSHIP_TABS: { id: Ownership; label: string; hint: string }[] = [
  { id: 'private', label: 'Meus avatares', hint: 'Avatares estáticos da sua conta HeyGen (ex.: UrassaBorges).' },
  { id: 'public', label: 'Avatares prontos', hint: 'Avatares públicos disponibilizados pela HeyGen.' },
];

function AvatarCard({ avatar }: { avatar: AdminAvatar }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(avatar.id);
      setCopied(true);
      toast.success(`ID de "${avatar.name}" copiado.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Não foi possível copiar. Selecione e copie manualmente.');
    }
  };

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-border bg-background/60">
      <div className="relative aspect-[4/5] w-full bg-muted">
        {avatar.previewImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar.previewImageUrl}
            alt={`Prévia do avatar ${avatar.name}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <UserCircleIcon className="h-14 w-14" aria-hidden="true" />
          </div>
        )}
        {avatar.status && avatar.status !== 'completed' && (
          <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            {avatar.status}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <p className="truncate text-sm font-extrabold text-foreground" title={avatar.name}>
            {avatar.name}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {avatar.avatarType.replace('_', ' ')}
            {avatar.gender ? ` · ${avatar.gender}` : ''}
          </p>
        </div>
        <code className="break-all rounded-md bg-muted px-2 py-1 text-[10px] text-foreground">{avatar.id}</code>
        <button
          type="button"
          onClick={handleCopy}
          className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90"
        >
          {copied ? (
            <CheckIcon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {copied ? 'Copiado' : 'Copiar ID (avatarId)'}
        </button>
      </div>
    </li>
  );
}

export default function AvatarsSection() {
  const [ownership, setOwnership] = useState<Ownership>('private');
  const [avatars, setAvatars] = useState<AdminAvatar[]>([]);
  const [nextToken, setNextToken] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (target: Ownership) => {
    setLoading(true);
    setError(null);
    setAvatars([]);
    try {
      const r = await adminApi.listAvatars(target);
      setAvatars(r.avatars ?? []);
      setHasMore(r.hasMore);
      setNextToken(r.nextToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível listar os avatares.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(ownership);
  }, [ownership, load]);

  const handleMore = async () => {
    if (!nextToken) return;
    setLoadingMore(true);
    try {
      const r = await adminApi.listAvatars(ownership, nextToken);
      setAvatars((prev) => [...prev, ...(r.avatars ?? [])]);
      setHasMore(r.hasMore);
      setNextToken(r.nextToken);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível carregar mais avatares.');
    } finally {
      setLoadingMore(false);
    }
  };

  const current = OWNERSHIP_TABS.find((t) => t.id === ownership);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-foreground">Avatares da HeyGen</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Lista em tempo real usando a chave HEYGEN_API_KEY do servidor. Copie o ID do avatar para usar como{' '}
            <code className="rounded bg-muted px-1">avatarId</code> na renderização de vídeo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load(ownership)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs font-bold text-foreground transition hover:bg-secondary disabled:opacity-60"
        >
          <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Atualizar
        </button>
      </div>

      <div className="mt-4 flex gap-1" role="tablist" aria-label="Tipo de avatar">
        {OWNERSHIP_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={ownership === t.id}
            onClick={() => setOwnership(t.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              ownership === t.id
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{current?.hint}</p>

      {loading && <p className="mt-4 text-sm text-muted-foreground">Carregando avatares da HeyGen...</p>}

      {error && !loading && (
        <div className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
          {error}
        </div>
      )}

      {!loading && !error && avatars.length === 0 && (
        <p className="mt-4 rounded-lg bg-muted px-3 py-3 text-sm text-muted-foreground">
          Nenhum avatar encontrado nesta categoria.
        </p>
      )}

      {!loading && avatars.length > 0 && (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {avatars.length} avatar{avatars.length > 1 ? 'es' : ''} listado{avatars.length > 1 ? 's' : ''}
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {avatars.map((a) => (
              <AvatarCard key={a.id} avatar={a} />
            ))}
          </ul>
          {hasMore && (
            <button
              type="button"
              onClick={handleMore}
              disabled={loadingMore}
              className="mt-4 rounded-lg bg-muted px-4 py-2 text-sm font-bold text-foreground transition hover:bg-secondary disabled:opacity-60"
            >
              {loadingMore ? 'Carregando...' : 'Carregar mais'}
            </button>
          )}
        </>
      )}
    </section>
  );
}
