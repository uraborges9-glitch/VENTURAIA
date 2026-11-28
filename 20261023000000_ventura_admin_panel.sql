-- Ventura IA: Painel de Administracao (campanhas, disparos e gestao de leads)
-- Acesso somente via funcoes protegidas por segredo de servidor. Sem leitura publica.

-- 1. Tabelas
CREATE TABLE IF NOT EXISTS public.ventura_admin_secrets (
    id INTEGER PRIMARY KEY DEFAULT 1,
    secret_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ventura_admin_secrets_single_row CHECK (id = 1)
);

CREATE TABLE IF NOT EXISTS public.ventura_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT 'magazine',
    channel TEXT NOT NULL DEFAULT 'whatsapp',
    message TEXT NOT NULL,
    offer_summary TEXT,
    status TEXT NOT NULL DEFAULT 'rascunho',
    audience_status TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.ventura_dispatches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES public.ventura_campaigns(id) ON DELETE CASCADE,
    lead_id UUID REFERENCES public.ventura_leads(id) ON DELETE SET NULL,
    whatsapp TEXT,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMPTZ
);

-- 2. Indices
CREATE INDEX IF NOT EXISTS idx_ventura_campaigns_created_at ON public.ventura_campaigns(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ventura_campaigns_brand ON public.ventura_campaigns(brand);
CREATE INDEX IF NOT EXISTS idx_ventura_dispatches_campaign ON public.ventura_dispatches(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ventura_dispatches_status ON public.ventura_dispatches(status);

-- 3. Funcoes (antes das policies)
CREATE OR REPLACE FUNCTION public.ventura_admin_check(p_secret TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $func$
    SELECT EXISTS (
        SELECT 1 FROM public.ventura_admin_secrets s
        WHERE s.id = 1 AND s.secret_hash = encode(digest(p_secret, 'sha256'), 'hex')
    );
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_bootstrap(p_secret TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $func$
BEGIN
    IF p_secret IS NULL OR length(p_secret) < 16 THEN
        RETURN FALSE;
    END IF;
    IF EXISTS (SELECT 1 FROM public.ventura_admin_secrets WHERE id = 1) THEN
        RETURN public.ventura_admin_check(p_secret);
    END IF;
    INSERT INTO public.ventura_admin_secrets (id, secret_hash)
    VALUES (1, encode(digest(p_secret, 'sha256'), 'hex'))
    ON CONFLICT (id) DO NOTHING;
    RETURN public.ventura_admin_check(p_secret);
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_list_leads(
    p_secret TEXT,
    p_brand TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_limit INTEGER DEFAULT 200
)
RETURNS SETOF public.ventura_leads
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    RETURN QUERY
    SELECT l.* FROM public.ventura_leads l
    WHERE (p_brand IS NULL OR l.brand = p_brand)
      AND (p_status IS NULL OR l.status = p_status)
    ORDER BY l.created_at DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 1000);
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_lead_stats(p_secret TEXT)
RETURNS TABLE(total BIGINT, com_consentimento BIGINT, novos BIGINT, contatados BIGINT, convertidos BIGINT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    RETURN QUERY
    SELECT
        COUNT(*)::BIGINT,
        COUNT(*) FILTER (WHERE l.consent_whatsapp)::BIGINT,
        COUNT(*) FILTER (WHERE l.status = 'novo')::BIGINT,
        COUNT(*) FILTER (WHERE l.status = 'contatado')::BIGINT,
        COUNT(*) FILTER (WHERE l.status = 'convertido')::BIGINT
    FROM public.ventura_leads l;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_update_lead(
    p_secret TEXT,
    p_id UUID,
    p_status TEXT DEFAULT NULL,
    p_consent BOOLEAN DEFAULT NULL,
    p_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    UPDATE public.ventura_leads l
    SET status = COALESCE(p_status, l.status),
        consent_whatsapp = COALESCE(p_consent, l.consent_whatsapp),
        notes = COALESCE(p_notes, l.notes),
        updated_at = CURRENT_TIMESTAMP
    WHERE l.id = p_id;
    RETURN FOUND;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_delete_lead(p_secret TEXT, p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    DELETE FROM public.ventura_leads l WHERE l.id = p_id;
    RETURN FOUND;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_list_campaigns(p_secret TEXT)
RETURNS TABLE(
    id UUID, title TEXT, brand TEXT, channel TEXT, message TEXT, offer_summary TEXT,
    status TEXT, audience_status TEXT, created_at TIMESTAMPTZ,
    total_dispatches BIGINT, sent_dispatches BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    RETURN QUERY
    SELECT c.id, c.title, c.brand, c.channel, c.message, c.offer_summary,
           c.status, c.audience_status, c.created_at,
           (SELECT COUNT(*) FROM public.ventura_dispatches d WHERE d.campaign_id = c.id)::BIGINT,
           (SELECT COUNT(*) FROM public.ventura_dispatches d WHERE d.campaign_id = c.id AND d.status = 'enviado')::BIGINT
    FROM public.ventura_campaigns c
    ORDER BY c.created_at DESC
    LIMIT 100;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_save_campaign(
    p_secret TEXT,
    p_title TEXT,
    p_brand TEXT,
    p_channel TEXT,
    p_message TEXT,
    p_offer_summary TEXT DEFAULT NULL,
    p_audience_status TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
DECLARE
    new_id UUID;
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    INSERT INTO public.ventura_campaigns (title, brand, channel, message, offer_summary, audience_status)
    VALUES (p_title, COALESCE(p_brand, 'magazine'), COALESCE(p_channel, 'whatsapp'), p_message, p_offer_summary, p_audience_status)
    RETURNING public.ventura_campaigns.id INTO new_id;
    RETURN new_id;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_delete_campaign(p_secret TEXT, p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    DELETE FROM public.ventura_campaigns c WHERE c.id = p_id;
    RETURN FOUND;
END;
$func$;

-- Enfileira disparos para leads COM consentimento de WhatsApp e numero valido
CREATE OR REPLACE FUNCTION public.ventura_admin_queue_dispatch(
    p_secret TEXT,
    p_campaign_id UUID,
    p_audience_status TEXT DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
DECLARE
    camp RECORD;
    queued INTEGER;
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    SELECT * INTO camp FROM public.ventura_campaigns c WHERE c.id = p_campaign_id LIMIT 1;
    IF camp.id IS NULL THEN
        RAISE EXCEPTION 'campaign_not_found';
    END IF;

    INSERT INTO public.ventura_dispatches (campaign_id, lead_id, whatsapp, message)
    SELECT camp.id, l.id, l.whatsapp, camp.message
    FROM public.ventura_leads l
    WHERE l.whatsapp IS NOT NULL
      AND l.consent_whatsapp = TRUE
      AND l.brand = camp.brand
      AND (p_audience_status IS NULL OR l.status = p_audience_status)
      AND NOT EXISTS (
          SELECT 1 FROM public.ventura_dispatches d
          WHERE d.campaign_id = camp.id AND d.lead_id = l.id
      );
    GET DIAGNOSTICS queued = ROW_COUNT;

    UPDATE public.ventura_campaigns c
    SET status = 'em_disparo', audience_status = p_audience_status, updated_at = CURRENT_TIMESTAMP
    WHERE c.id = camp.id;

    RETURN queued;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_list_dispatches(p_secret TEXT, p_campaign_id UUID)
RETURNS SETOF public.ventura_dispatches
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    RETURN QUERY
    SELECT d.* FROM public.ventura_dispatches d
    WHERE d.campaign_id = p_campaign_id
    ORDER BY d.created_at ASC
    LIMIT 1000;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_mark_dispatch(
    p_secret TEXT,
    p_id UUID,
    p_status TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
DECLARE
    lead UUID;
    camp UUID;
BEGIN
    IF NOT public.ventura_admin_check(p_secret) THEN
        RAISE EXCEPTION 'unauthorized';
    END IF;
    IF p_status NOT IN ('pendente', 'enviado', 'falhou') THEN
        RAISE EXCEPTION 'invalid_status';
    END IF;
    UPDATE public.ventura_dispatches d
    SET status = p_status,
        sent_at = CASE WHEN p_status = 'enviado' THEN CURRENT_TIMESTAMP ELSE d.sent_at END
    WHERE d.id = p_id
    RETURNING d.lead_id, d.campaign_id INTO lead, camp;

    IF p_status = 'enviado' AND lead IS NOT NULL THEN
        UPDATE public.ventura_leads l
        SET status = CASE WHEN l.status = 'novo' THEN 'contatado' ELSE l.status END,
            updated_at = CURRENT_TIMESTAMP
        WHERE l.id = lead;
    END IF;

    IF camp IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.ventura_dispatches d WHERE d.campaign_id = camp AND d.status = 'pendente'
    ) THEN
        UPDATE public.ventura_campaigns c SET status = 'concluida', updated_at = CURRENT_TIMESTAMP WHERE c.id = camp;
    END IF;

    RETURN FOUND;
END;
$func$;

-- 4. RLS: tabelas fechadas (sem policies) - acesso somente pelas funcoes SECURITY DEFINER
ALTER TABLE public.ventura_admin_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventura_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventura_dispatches ENABLE ROW LEVEL SECURITY;

-- 5. Permissoes de execucao das funcoes (chamadas pelo servidor com a chave anon)
GRANT EXECUTE ON FUNCTION public.ventura_admin_check(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_bootstrap(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_list_leads(TEXT, TEXT, TEXT, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_lead_stats(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_update_lead(TEXT, UUID, TEXT, BOOLEAN, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_delete_lead(TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_list_campaigns(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_save_campaign(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_delete_campaign(TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_queue_dispatch(TEXT, UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_list_dispatches(TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ventura_admin_mark_dispatch(TEXT, UUID, TEXT) TO anon, authenticated;
