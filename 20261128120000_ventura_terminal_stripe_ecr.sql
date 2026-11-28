-- VenturIA: Motor Central de Autorização de Identidade, Pagamentos Stripe e Integração ECR Magazine Ventura

CREATE TABLE IF NOT EXISTS public.magazine_clientes_ecr (
    cpf TEXT PRIMARY KEY,
    cliente_id_ecr TEXT,
    nome TEXT NOT NULL,
    telefone TEXT,
    email TEXT,
    status_credito TEXT NOT NULL DEFAULT 'APROVADO',
    limite_crediario NUMERIC(12, 2),
    ultimo_protocolo_biometria TEXT,
    sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.magazine_terminal_transacoes (
    id UUID PRIMARY KEY,
    terminal_id TEXT NOT NULL,
    pedido_id TEXT NOT NULL,
    cpf_cliente TEXT NOT NULL,
    cliente_nome TEXT,
    cliente_id_ecr TEXT,
    categoria_produto TEXT NOT NULL CHECK (categoria_produto IN ('perfume', 'roupa')),
    quantidade_itens INTEGER NOT NULL DEFAULT 1,
    modalidade TEXT NOT NULL CHECK (modalidade IN ('crediario_pix', 'compra_programada', 'pix_avista', 'cartao_credito')),
    valor_tabela NUMERIC(12, 2) NOT NULL,
    percentual_desconto NUMERIC(5, 2) NOT NULL DEFAULT 0,
    valor_desconto NUMERIC(12, 2) NOT NULL DEFAULT 0,
    valor_liquido NUMERIC(12, 2) NOT NULL,
    valor_entrada_imediata NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    liberar_produto BOOLEAN NOT NULL DEFAULT FALSE,
    biometria_aprovada BOOLEAN NOT NULL DEFAULT FALSE,
    protocolo_biometria TEXT NOT NULL,
    motivo_bloqueio TEXT,
    stripe_payment_intent_id TEXT,
    ultimo_stripe_event_id TEXT,
    parcelas JSONB NOT NULL DEFAULT '[]'::jsonb,
    itens_catalogo JSONB NOT NULL DEFAULT '[]'::jsonb,
    terminal_webhook_url TEXT,
    numero_cupom_ecr TEXT,
    chave_fiscal_ecr TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mag_tx_pedido ON public.magazine_terminal_transacoes(pedido_id);
CREATE INDEX IF NOT EXISTS idx_mag_tx_cpf ON public.magazine_terminal_transacoes(cpf_cliente);
CREATE INDEX IF NOT EXISTS idx_mag_tx_status ON public.magazine_terminal_transacoes(status);
CREATE INDEX IF NOT EXISTS idx_mag_tx_stripe_pi ON public.magazine_terminal_transacoes(stripe_payment_intent_id);

CREATE TABLE IF NOT EXISTS public.magazine_ecr_sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transacao_id UUID NOT NULL,
    pedido_id TEXT NOT NULL,
    terminal_id TEXT NOT NULL,
    cpf_cliente TEXT NOT NULL,
    evento TEXT NOT NULL,
    status_pedido TEXT NOT NULL,
    enviado_ecr_remoto BOOLEAN NOT NULL DEFAULT FALSE,
    protocolo_ecr TEXT NOT NULL,
    detalhe TEXT,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mag_ecr_logs_tx ON public.magazine_ecr_sync_logs(transacao_id);
CREATE INDEX IF NOT EXISTS idx_mag_ecr_logs_pedido ON public.magazine_ecr_sync_logs(pedido_id);
