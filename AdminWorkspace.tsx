'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  SparklesIcon,
  MegaphoneIcon,
  UsersIcon,
  LinkIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import AppLogo from '@/components/ui/AppLogo';
import PinGate from './PinGate';
import CommandTab from './CommandTab';
import CampaignsTab from './CampaignsTab';
import LeadsTab from './LeadsTab';
import IntegrationsTab from './IntegrationsTab';
import { adminApi, type AdminBrand } from './adminApi';
import Icon from '@/components/ui/AppIcon';


type TabId = 'comando' | 'campanhas' | 'leads' | 'integracoes';

const TABS: { id: TabId; label: string; Icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: 'comando', label: 'Comando IA', Icon: SparklesIcon },
  { id: 'campanhas', label: 'Campanhas e disparos', Icon: MegaphoneIcon },
  { id: 'leads', label: 'Leads', Icon: UsersIcon },
  { id: 'integracoes', label: 'Integrações', Icon: LinkIcon },
];

export default function AdminWorkspace() {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [tab, setTab] = useState<TabId>('integracoes');
  const [draft, setDraft] = useState<{ message: string; brand: AdminBrand } | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .sessionStatus()
      .then((s) => {
        if (!active) return;
        setConfigured(s.configured);
        setAuthenticated(s.authenticated);
      })
      .catch(() => {
        if (active) toast.error('Não foi possível verificar o acesso.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } finally {
      // Acesso provisório aberto: o painel permanece liberado após "Sair".
      setTab('integracoes');
    }
  };

  const handleUseAsCampaign = useCallback((d: { message: string; brand: AdminBrand }) => {
    setDraft(d);
    setTab('campanhas');
  }, []);

  const handleDraftConsumed = useCallback(() => setDraft(null), []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1B0B14] text-sm text-white/60">
        Verificando acesso...
      </div>
    );
  }

  if (!authenticated) {
    return <PinGate configured={configured} onAuthenticated={() => setAuthenticated(true)} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background bg-ventura-glow">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <AppLogo size={32} />
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-tight text-foreground">
                Ventura <span className="text-primary">IA</span>
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Painel de administração
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs font-bold text-foreground transition hover:bg-secondary"
          >
            <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
            Sair
          </button>
        </div>

        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2" aria-label="Seções do painel">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                tab === id
                  ? 'bg-primary text-primary-foreground shadow-soft'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-5">
        {tab === 'comando' && <CommandTab onUseAsCampaign={handleUseAsCampaign} />}
        {tab === 'campanhas' && <CampaignsTab draft={draft} onDraftConsumed={handleDraftConsumed} />}
        {tab === 'leads' && <LeadsTab />}
        {tab === 'integracoes' && <IntegrationsTab />}
      </main>
    </div>
  );
}
