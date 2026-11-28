-- Ventura IA: leads e cadastros de prospecção (Magazine Ventura e Nossa Música)

CREATE TABLE IF NOT EXISTS public.ventura_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT,
    whatsapp TEXT,
    email TEXT,
    source_type TEXT NOT NULL DEFAULT 'chat',
    source_url TEXT,
    brand TEXT NOT NULL DEFAULT 'magazine',
    status TEXT NOT NULL DEFAULT 'novo',
    consent_whatsapp BOOLEAN NOT NULL DEFAULT false,
    mv_customer_id UUID,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ventura_leads_whatsapp_unique
    ON public.ventura_leads (whatsapp)
    WHERE whatsapp IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ventura_leads_brand ON public.ventura_leads(brand);
CREATE INDEX IF NOT EXISTS idx_ventura_leads_status ON public.ventura_leads(status);
CREATE INDEX IF NOT EXISTS idx_ventura_leads_created_at ON public.ventura_leads(created_at DESC);

ALTER TABLE public.ventura_leads ENABLE ROW LEVEL SECURITY;

-- Captacao: qualquer visitante pode cadastrar um lead (insert-only).
-- Nao ha policy de SELECT/UPDATE/DELETE: dados pessoais nao sao lidos pelo navegador.
DROP POLICY IF EXISTS "ventura_leads_public_insert" ON public.ventura_leads;
CREATE POLICY "ventura_leads_public_insert" ON public.ventura_leads
FOR INSERT TO public WITH CHECK (true);
