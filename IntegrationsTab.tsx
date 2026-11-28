'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardDocumentIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminApi } from './adminApi';
import AvatarsSection from './AvatarsSection';

type UsageRow = { brand: string; total: number; last24h: number; errors: number; lastRequest: string | null };

interface AppIntegration {
  id: 'magazine' | 'musica' | 'conteudo';
  name: string;
  description: string;
}

const APPS: AppIntegration[] = [
  { id: 'magazine', name: 'Magazine Ventura', description: 'Loja de perfumes pocket e vestuário de alto padrão.' },
  { id: 'musica', name: 'Nossa Música', description: 'Criação de músicas e videoclipes personalizados.' },
  { id: 'conteudo', name: 'Criador de Conteúdo', description: 'Textos, legendas e roteiros para divulgação.' },
];

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copiado.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Não foi possível copiar. Selecione e copie manualmente.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90"
    >
      {copied ? (
        <CheckIcon className="h-4 w-4" aria-hidden="true" />
      ) : (
        <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
      )}
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  );
}

function UrlRow({ title, method, url }: { title: string; method: string; url: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/60 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</p>
        <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground">{method}</span>
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
          {url}
        </code>
        <CopyButton value={url} label="URL" />
      </div>
    </div>
  );
}

export default function IntegrationsTab() {
  const [origin, setOrigin] = useState('');
  const [key, setKey] = useState<string | null>(null);
  const [brandKeys, setBrandKeys] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [usage, setUsage] = useState<UsageRow[]>([]);

  useEffect(() => {
    setOrigin(window.location.origin);
    let active = true;
    adminApi
      .integrationKey()
      .then((r) => {
        if (!active) return;
        setKey(r.key);
        setBrandKeys(r.keys ?? {});
        if (r.baseUrl) setOrigin(r.baseUrl);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    adminApi
      .apiUsage()
      .then((r) => {
        if (active) setUsage(r.usage);
      })
      .catch(() => {
        if (active) setUsage([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const chatUrl = `${origin}/api/ventura/integration/chat`;
  const generateUrl = `${origin}/api/ventura/integration/generate`;
  const speechUrl = `${origin}/api/ventura/integration/speech`;
  const scriptUrl = `${origin}/api/ventura/integration/script`;
  const videoUrl = `${origin}/api/ventura/integration/video`;
  const avatarsUrl = `${origin}/api/ventura/integration/avatars`;
  const leadsUrl = `${origin}/api/ventura/integration/leads`;
  const statusUrl = `${origin}/api/ventura/integration/status`;
  const healthUrl = `${origin}/api/ventura/integration/health`;
  const clipUrl = `${origin}/api/ventura/social/clip`;

  const exampleGenerate = useMemo(
    () =>
      `curl -X POST "${generateUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Ventura-Key: ${brandKeys.musica ?? 'SUA_CHAVE'}" \\\n  --max-time 120 \\\n  -d '{"brand":"musica","type":"musica","script":true,"scenes":6,"audio":true,"video":true,"prompt":"Música de aniversário de 30 anos para a Ana, que ama o mar"}'`,
    [generateUrl, brandKeys]
  );

  const exampleChat = useMemo(
    () =>
      `curl -X POST "${chatUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Ventura-Key: ${brandKeys.magazine ?? 'SUA_CHAVE'}" \\\n  -d '{"brand":"magazine","message":"Quais perfumes vocês têm?"}'`,
    [chatUrl, brandKeys]
  );

  const exampleLeads = useMemo(
    () =>
      `curl -X POST "${leadsUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Ventura-Key: ${brandKeys.magazine ?? 'SUA_CHAVE'}" \\\n  -d '{"fullName":"Maria","whatsapp":"11999998888","brand":"magazine","consentWhatsapp":true}'`,
    [leadsUrl, brandKeys]
  );

  const allKeysText = `URL base da Ventura IA: ${origin}\n\n${APPS.map((app) => `${app.name} (brand: ${app.id})\n${brandKeys[app.id] ?? ''}`).join('\n\n')}`;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border-2 border-primary bg-card p-5 shadow-soft">
        <h2 className="text-lg font-extrabold text-foreground">URL atual da Ventura IA</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Use esta URL base em todos os apps (Nossa Música, Magazine Ventura e Criador de Conteúdo).
        </p>
        <div className="mt-3 flex items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg bg-muted px-3 py-3 text-sm font-bold text-foreground">
            {origin || 'Carregando...'}
          </code>
          {origin && <CopyButton value={origin} label="URL base" />}
        </div>
      </section>

      <section className="rounded-2xl border-2 border-primary bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">Chaves de API dos aplicativos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Uma chave exclusiva para cada app. Copie e cole no aplicativo correspondente, no cabeçalho{' '}
              <code className="rounded bg-muted px-1">X-Ventura-Key</code>.
            </p>
            <p className="mt-2 inline-block rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
              Chaves fixas e permanentes · Validade: NEVER (nunca expiram) · Independentes do ADMIN_PIN
            </p>
          </div>
          {Object.keys(brandKeys).length > 0 && <CopyButton value={allKeysText} label="Todas as chaves" />}
        </div>

        {loading && <p className="mt-4 text-sm text-muted-foreground">Gerando chaves...</p>}
        {error && !loading && (
          <div className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
            <p>{error}</p>
            <p className="mt-1 text-xs font-normal">
              Recarregue a página para tentar novamente. As chaves não dependem do PIN.
            </p>
          </div>
        )}

        {!loading && !error && (
          <div className="mt-4 flex flex-col gap-3">
            {APPS.map((app) => (
              <div key={app.id} className="rounded-xl border border-border bg-background/60 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-extrabold text-foreground">{app.name}</p>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground">
                    brand: {app.id}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 select-all break-all rounded-lg bg-muted px-3 py-3 text-sm font-bold text-foreground">
                    {brandKeys[app.id] ?? '—'}
                  </code>
                  {brandKeys[app.id] && <CopyButton value={brandKeys[app.id]} label={`Chave ${app.name}`} />}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AvatarsSection />

      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-extrabold text-foreground">Integração dos aplicativos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Copie as URLs abaixo e cole na configuração de cada aplicativo (Magazine Ventura, Nossa Música e Criador de
          Conteúdo). As três apps usam as mesmas URLs; cada app usa a sua chave e o seu valor de{' '}
          <strong>brand</strong>.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">Chave geral (opcional)</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Funciona em qualquer app. Prefira a chave exclusiva de cada app acima. Não compartilhe publicamente.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
            {loading
              ? 'Carregando...'
              : error
                ? error
                : key
                  ? showKey
                    ? key
                    : '•'.repeat(32)
                  : '—'}
          </code>
          {key && (
            <>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                className="inline-flex shrink-0 items-center rounded-lg bg-muted px-3 py-2 text-foreground transition hover:bg-secondary"
              >
                {showKey ? (
                  <EyeSlashIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <CopyButton value={key} label="Chave" />
            </>
          )}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {APPS.map((app) => (
          <section key={app.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div>
              <h3 className="text-base font-extrabold text-foreground">{app.name}</h3>
              <p className="text-xs text-muted-foreground">{app.description}</p>
            </div>
            <UrlRow title="URL do chat" method="POST" url={chatUrl} />
            <UrlRow title="URL de geração de conteúdo (use audio:true para letra + voz)" method="POST" url={generateUrl} />
            <UrlRow title="URL de voz (texto em áudio)" method="POST" url={speechUrl} />
            <UrlRow title="URL de roteiro cena por cena (Gemini)" method="POST" url={scriptUrl} />
            <UrlRow title="URL de vídeo (HeyGen): POST cria, GET ?id=...&brand=... consulta" method="POST" url={videoUrl} />
            <UrlRow title="URL de avatares HeyGen: GET ?brand=...&ownership=private|public" method="GET" url={avatarsUrl} />
            <UrlRow title="URL de cadastro de leads" method="POST" url={leadsUrl} />
            <UrlRow title="URL de status (teste de conexão)" method="GET" url={statusUrl} />
            <UrlRow title="URL de saúde das APIs externas" method="GET" url={healthUrl} />
            <UrlRow title="URL do clipe social 40 s em 9:16 (app_url + vídeo)" method="POST" url={clipUrl} />
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Valor de brand</p>
                <code className="text-sm font-bold text-primary">{app.id}</code>
              </div>
              <CopyButton value={app.id} label="Valor de brand" />
            </div>
            {(() => {
              const u = usage.find((x) => x.brand === app.id);
              return (
                <p className="text-xs text-muted-foreground">
                  {u
                    ? `Requisições: ${u.total} no total · ${u.last24h} nas últimas 24h · ${u.errors} com erro`
                    : 'Nenhuma requisição recebida ainda.'}
                </p>
              );
            })()}
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">Como usar</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Copie a chave de integração e as URLs do app desejado.</li>
          <li>
            No app, faça chamadas <strong>POST</strong> com os cabeçalhos <code className="rounded bg-muted px-1">Content-Type: application/json</code>{' '}
            e <code className="rounded bg-muted px-1">X-Ventura-Key</code>.
          </li>
          <li>
            Chat: envie <code className="rounded bg-muted px-1">{'{ brand, message, history? }'}</code> e receba{' '}
            <code className="rounded bg-muted px-1">{'{ reply }'}</code>.
          </li>
          <li>
            Geração de conteúdo: envie <code className="rounded bg-muted px-1">{'{ brand, type, prompt, context? }'}</code>{' '}
            (type: texto, legenda, roteiro, campanha, musica ou descricao) e receba{' '}
            <code className="rounded bg-muted px-1">{'{ content }'}</code>. Com{' '}
            <code className="rounded bg-muted px-1">{'script: true'}</code> a resposta inclui também{' '}
            <code className="rounded bg-muted px-1">{'script.scenes[]'}</code> (texto e prompt visual de cada cena), e com{' '}
            <code className="rounded bg-muted px-1">{'audio: true'}</code> o áudio da voz, e com{' '}
            <code className="rounded bg-muted px-1">{'video: true'}</code> (junto com audio) inicia a renderização do vídeo e devolve{' '}
            <code className="rounded bg-muted px-1">{'video.id'}</code>.
          </li>
          <li>
            Vídeo: a renderização é assíncrona. Consulte{' '}
            <code className="rounded bg-muted px-1">{'GET /video?id=VIDEO_ID&brand=musica'}</code> a cada 30 segundos até{' '}
            <code className="rounded bg-muted px-1">{'video.status = "completed"'}</code> e use{' '}
            <code className="rounded bg-muted px-1">{'video.videoUrl'}</code>. Envie{' '}
            <code className="rounded bg-muted px-1">{'avatarId'}</code> ou defina HEYGEN_AVATAR_ID no ambiente.
          </li>
          <li>
            Roteiro: envie <code className="rounded bg-muted px-1">{'{ brand, source, scenes?, style? }'}</code> para{' '}
            <code className="rounded bg-muted px-1">/script</code> e receba o roteiro estruturado cena por cena.
          </li>
          <li>
            Leads: envie <code className="rounded bg-muted px-1">{'{ fullName, whatsapp, email, brand, consentWhatsapp }'}</code> (ou uma lista em{' '}
            <code className="rounded bg-muted px-1">leads</code>, até 200).
          </li>
        </ol>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Exemplo: chat</p>
              <CopyButton value={exampleChat} label="Exemplo" />
            </div>
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-[11px] leading-relaxed text-foreground">{exampleChat}</pre>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Exemplo: geração de conteúdo</p>
              <CopyButton value={exampleGenerate} label="Exemplo" />
            </div>
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-[11px] leading-relaxed text-foreground">{exampleGenerate}</pre>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Exemplo: cadastro de lead</p>
              <CopyButton value={exampleLeads} label="Exemplo" />
            </div>
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-[11px] leading-relaxed text-foreground">{exampleLeads}</pre>
          </div>
        </div>
      </section>
    </div>
  );
}
