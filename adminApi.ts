export type AdminBrand = 'magazine' | 'musica' | 'conteudo';
export type AdminMode = 'livre' | 'campanha' | 'texto' | 'juridico';
export type LeadStatus = 'novo' | 'contatado' | 'convertido' | 'descartado';

export interface AdminLead {
  id: string;
  full_name: string | null;
  whatsapp: string | null;
  email: string | null;
  source_type: string;
  source_url: string | null;
  brand: string;
  status: string;
  consent_whatsapp: boolean;
  notes: string | null;
  created_at: string;
}

export interface LeadStats {
  total: number;
  comConsentimento: number;
  novos: number;
  contatados: number;
  convertidos: number;
}

export interface AdminCampaign {
  id: string;
  title: string;
  brand: string;
  channel: string;
  message: string;
  offer_summary: string | null;
  status: string;
  audience_status: string | null;
  created_at: string;
  total_dispatches: number;
  sent_dispatches: number;
}

export interface AdminDispatch {
  id: string;
  campaign_id: string;
  lead_id: string | null;
  whatsapp: string | null;
  message: string;
  status: string;
  created_at: string;
  sent_at: string | null;
}

export interface CommandMessage {
  role: 'user' | 'assistant';
  content: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error ?? 'Não foi possível concluir a operação.';
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const adminApi = {
  sessionStatus: () => request<{ configured: boolean; authenticated: boolean }>('/api/admin/session'),
  login: (pin: string) =>
    request<{ authenticated: boolean }>('/api/admin/session', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
  logout: () => request<{ authenticated: boolean }>('/api/admin/session', { method: 'DELETE' }),

  integrationKey: () =>
    request<{ key: string; keys: Record<'magazine' | 'musica' | 'conteudo', string>; baseUrl?: string }>('/api/admin/integration'),
  listAvatars: (ownership: 'private' | 'public', token?: string | null) => {
    const params = new URLSearchParams({ ownership });
    if (token) params.set('token', token);
    return request<{
      ownership: 'private' | 'public';
      avatars: AdminAvatar[];
      hasMore: boolean;
      nextToken: string | null;
    }>(`/api/admin/avatars?${params.toString()}`);
  },
  apiUsage: () =>
    request<{
      usage: { brand: string; total: number; last24h: number; errors: number; lastRequest: string | null }[];
    }>('/api/admin/usage'),

  command: (payload: { prompt: string; brand: AdminBrand; mode: AdminMode; history: CommandMessage[] }) =>
    request<{ content: string }>('/api/admin/command', { method: 'POST', body: JSON.stringify(payload) }),

  listLeads: (filters: { brand?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters.brand) params.set('brand', filters.brand);
    if (filters.status) params.set('status', filters.status);
    return request<{ leads: AdminLead[]; stats: LeadStats }>(`/api/admin/leads?${params.toString()}`);
  },
  updateLead: (payload: { id: string; status?: string; consentWhatsapp?: boolean; notes?: string }) =>
    request<{ ok: boolean }>('/api/admin/leads', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteLead: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/leads?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listCampaigns: () => request<{ campaigns: AdminCampaign[] }>('/api/admin/campaigns'),
  listDispatches: (campaignId: string) =>
    request<{ dispatches: AdminDispatch[] }>(`/api/admin/campaigns?dispatches=${encodeURIComponent(campaignId)}`),
  saveCampaign: (payload: { title: string; brand: AdminBrand; message: string; offerSummary?: string }) =>
    request<{ id: string }>('/api/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify({ action: 'save', ...payload }),
    }),
  queueDispatch: (campaignId: string, audienceStatus: string | null) =>
    request<{ queued: number }>('/api/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify({ action: 'queue', campaignId, audienceStatus }),
    }),
  markDispatch: (dispatchId: string, status: 'pendente' | 'enviado' | 'falhou') =>
    request<{ ok: boolean }>('/api/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify({ action: 'mark', dispatchId, status }),
    }),
  deleteCampaign: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/campaigns?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  prospect: (urls: string[], brand: AdminBrand) =>
    request<{
      scanned: number;
      found: number;
      saved: number;
      contacts: { whatsapp: string; fullName: string | null; sourceUrl: string }[];
    }>('/api/ventura/prospect', { method: 'POST', body: JSON.stringify({ urls, brand, save: true }) }),
};

export const BRAND_LABELS: Record<string, string> = {
  magazine: 'Magazine Ventura',
  musica: 'Nossa Música',
  conteudo: 'Criador de Conteúdo',
};

export const STATUS_LABELS: Record<string, string> = {
  novo: 'Novo',
  contatado: 'Contatado',
  convertido: 'Convertido',
  descartado: 'Descartado',
};

function AdminAvatar(...args: any[]): any {
  // eslint-disable-next-line no-console
  console.warn('Placeholder: AdminAvatar is not implemented yet.', args);
  return null;
}

export { AdminAvatar };