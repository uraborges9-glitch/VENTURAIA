-- Ventura IA: registro de requisicoes recebidas dos apps (Magazine Ventura, Nossa Musica, Criador de Conteudo)
-- Gravacao via funcao; leitura apenas por funcao protegida pelo segredo de servidor.

CREATE TABLE IF NOT EXISTS public.ventura_api_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    status_code INTEGER NOT NULL DEFAULT 200,
    duration_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ventura_api_requests_brand ON public.ventura_api_requests(brand);
CREATE INDEX IF NOT EXISTS idx_ventura_api_requests_created_at ON public.ventura_api_requests(created_at DESC);

ALTER TABLE public.ventura_api_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.ventura_api_log_request(
    p_brand TEXT,
    p_endpoint TEXT,
    p_status_code INTEGER,
    p_duration_ms INTEGER DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
BEGIN
    INSERT INTO public.ventura_api_requests (brand, endpoint, status_code, duration_ms)
    VALUES (
        LEFT(COALESCE(p_brand, 'desconhecido'), 40),
        LEFT(COALESCE(p_endpoint, ''), 80),
        COALESCE(p_status_code, 0),
        p_duration_ms
    );
    RETURN TRUE;
END;
$func$;

CREATE OR REPLACE FUNCTION public.ventura_admin_api_usage(p_secret TEXT)
RETURNS TABLE(
    brand TEXT,
    total BIGINT,
    ultimas_24h BIGINT,
    erros BIGINT,
    ultima_requisicao TIMESTAMPTZ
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
    SELECT r.brand,
           COUNT(*)::BIGINT,
           COUNT(*) FILTER (WHERE r.created_at > CURRENT_TIMESTAMP - INTERVAL '24 hours')::BIGINT,
           COUNT(*) FILTER (WHERE r.status_code >= 400)::BIGINT,
           MAX(r.created_at)
    FROM public.ventura_api_requests r
    GROUP BY r.brand
    ORDER BY r.brand;
END;
$func$;
