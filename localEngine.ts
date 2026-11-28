import {
  MAGAZINE_PRODUCTS,
  MAGAZINE_STORE_INFO,
  formatBRL,
  type MagazineProduct,
} from '@/lib/ventura/magazineCatalog';

export interface LocalHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function hasAny(text: string, terms: string[]): boolean {
  return terms.some((t) => text.includes(normalize(t)));
}

function describeProduct(p: MagazineProduct): string {
  const extra = p.kind === 'perfume' ? `inspirado em ${p.inspiredBy}` : p.inspiredBy;
  return `*${p.name}* (${extra}) — ${p.size}, ${formatBRL(p.price)}. Notas: ${p.notes.join(', ')}.`;
}

function findProducts(text: string): MagazineProduct[] {
  return MAGAZINE_PRODUCTS.filter((p) => hasAny(text, [p.name, ...p.keywords]));
}

/**
 * DIRETRIZ MAGAZINE VENTURA (Venturiar):
 * - Durante a navegação e a compra: foco exclusivo no e-commerce. NUNCA mencionar o Nossa Música.
 * - Somente no pós-venda (pedido finalizado/pago) o Nossa Música pode ser oferecido.
 */
const ORDER_COMPLETED_TERMS = [
  'paguei',
  'pago',
  'pagamento feito',
  'pagamento realizado',
  'pagamento confirmado',
  'pedido finalizado',
  'pedido concluido',
  'pedido confirmado',
  'pedido realizado',
  'compra finalizada',
  'compra concluida',
  'compra realizada',
  'compra confirmada',
  'finalizei',
  'ja comprei',
  'fiz o pix',
  'fiz o pagamento',
  'comprovante',
];

const MUSIC_INTEREST_TERMS = ['nossa musica', 'musica', 'musica personalizada', 'homenagem', 'clipe', 'videoclipe', 'streaming'];

export function isOrderCompleted(message: string, history: LocalHistoryItem[] = []): boolean {
  const userTexts = [message, ...history.filter((h) => h.role === 'user').map((h) => h.content)].map(normalize);
  return userTexts.some((t) => hasAny(t, ORDER_COMPLETED_TERMS));
}

const POST_SALE_MUSIC_OFFER =
  'Seu pedido está finalizado. Como agradecimento, quero te apresentar o Nossa Música: você conta sua história, escolhe o cenário e cria uma homenagem musical personalizada para quem você ama. Quer conhecer?';

/** Remove qualquer menção ao Nossa Música de respostas geradas durante a navegação/compra. */
export function stripMusicOfferDuringSale(reply: string): string {
  return reply
    .split(/\n+/)
    .filter((line) => !/nossa\s+m[uú]sica|streaming/i.test(line))
    .join('\n')
    .trim();
}

function magazineReply(message: string, history: LocalHistoryItem[]): string {
  const text = normalize(message);
  const perfumes = MAGAZINE_PRODUCTS.filter((p) => p.kind === 'perfume');
  const polos = MAGAZINE_PRODUCTS.filter((p) => p.kind === 'polo');

  if (isOrderCompleted(message, history)) {
    return `Pagamento recebido, muito obrigada pela compra no ${MAGAZINE_STORE_INFO.name}! A equipe vai confirmar entrega e detalhes com você pelo WhatsApp.\n\n${POST_SALE_MUSIC_OFFER}`;
  }

  if (hasAny(text, MUSIC_INTEREST_TERMS)) {
    return `Neste momento posso te ajudar apenas com os produtos do ${MAGAZINE_STORE_INFO.name}: perfumes pocket de ${MAGAZINE_STORE_INFO.pocketPerfumeSize} e ${MAGAZINE_STORE_INFO.clothing}. Quer ver os perfumes, as camisas ou fechar o seu pedido?`;
  }

  if (hasAny(text, ['whatsapp', 'zap', 'meu numero', 'meu telefone', 'me chama', 'meu email', 'meu e-mail']) || /\d{8,}/.test(text)) {
    return 'Perfeito! Seu contato foi recebido e só será usado com a sua autorização para enviar ofertas e novidades do Magazine Ventura. Quer que eu te mostre os perfumes ou as camisas polo?';
  }

  if (hasAny(text, ['quem e voce', 'quem é você', 'qual ia', 'chatgpt', 'openai', 'gemini', 'tecnologia', 'voce e um robo'])) {
    return 'Sou a Ventura IA, tecnologia própria da marca Ventura. Posso te ajudar com perfumes pocket, camisas polo e o fechamento do seu pedido no Magazine Ventura.';
  }

  if (hasAny(text, ['oi', 'ola', 'olá', 'bom dia', 'boa tarde', 'boa noite', 'hey', 'e ai']) && text.length < 25) {
    return `Olá! Que bom ter você no ${MAGAZINE_STORE_INFO.name}. Temos perfumes pocket de ${MAGAZINE_STORE_INFO.pocketPerfumeSize} a partir de ${formatBRL(Math.min(...perfumes.map((p) => p.price)))} e ${MAGAZINE_STORE_INFO.clothing}. O que você procura hoje?`;
  }

  if (hasAny(text, ['comprar', 'quero', 'pedido', 'fechar', 'finalizar', 'pagamento', 'pagar', 'pix', 'cartao'])) {
    const matched = findProducts(text);
    const last = [...history].reverse().find((h) => findProducts(normalize(h.content)).length > 0);
    const target = matched[0] ?? (last ? findProducts(normalize(last.content))[0] : undefined);
    if (target) {
      return `Ótima escolha! Vamos fechar o *${target.name}* por ${formatBRL(target.price)}. Me envie seu nome e WhatsApp para eu registrar o pedido e combinar o pagamento e a entrega.`;
    }
    return 'Vamos fechar seu pedido! Me diga qual produto você quer (perfume pocket ou camisa polo) e envie seu nome e WhatsApp para registrar.';
  }

  if (hasAny(text, ['frete', 'entrega', 'prazo', 'envio', 'correio', 'retirada'])) {
    return 'Os prazos e valores de entrega são confirmados no fechamento do pedido, de acordo com o seu endereço. Me diga o produto que você quer e seu WhatsApp para a equipe confirmar os detalhes.';
  }

  if (hasAny(text, ['troca', 'devolucao', 'devolução', 'garantia'])) {
    return 'Para trocas, devoluções e garantia, a equipe do Magazine Ventura confirma as condições diretamente com você. Deixe seu WhatsApp que entramos em contato.';
  }

  if (hasAny(text, ['loja', 'endereco', 'endereço', 'onde fica', 'horario', 'horário', 'funcionamento', 'sobre'])) {
    return `O ${MAGAZINE_STORE_INFO.name} trabalha com perfumes pocket de ${MAGAZINE_STORE_INFO.pocketPerfumeSize} inspirados em fragrâncias importadas e ${MAGAZINE_STORE_INFO.clothing}. Para endereço e horários, deixe seu WhatsApp e a equipe confirma com você.`;
  }

  const matched = findProducts(text);
  if (matched.length > 0 && matched.length <= 2) {
    return `${matched.map(describeProduct).join('\n\n')}\n\nQuer fechar o pedido ou ver outras opções?`;
  }

  if (hasAny(text, ['polo', 'camisa', 'roupa', 'vestuario', 'vestuário', 'pima', 'egipcio', 'egípcio', 'algodao', 'algodão'])) {
    return `${polos.map(describeProduct).join('\n\n')}\n\nTrabalhamos com ${MAGAZINE_STORE_INFO.clothing}. Quer fechar o seu tamanho?`;
  }

  if (hasAny(text, ['perfume', 'fragrancia', 'fragrância', 'cheiro', 'pocket', 'bolso', 'importado'])) {
    return `Nossos perfumes pocket de ${MAGAZINE_STORE_INFO.pocketPerfumeSize} são inspirados em fragrâncias importadas:\n\n${perfumes.map(describeProduct).join('\n\n')}\n\nQual combina mais com você?`;
  }

  if (hasAny(text, ['preco', 'preço', 'valor', 'quanto', 'custa', 'barato', 'catalogo', 'catálogo', 'produtos', 'opcoes', 'opções', 'tem o que'])) {
    const lines = MAGAZINE_PRODUCTS.map((p) => `• ${p.name} — ${formatBRL(p.price)} (${p.size})`);
    return `Aqui está o nosso catálogo:\n${lines.join('\n')}\n\nQuer detalhes de algum deles?`;
  }

  if (hasAny(text, ['presente', 'presentear', 'dia dos pais', 'dia das maes', 'namorad', 'aniversario', 'aniversário'])) {
    const gift = MAGAZINE_PRODUCTS.find((p) => p.badge === 'Presente ideal') ?? perfumes[0];
    return `Para presentear, recomendo o ${describeProduct(gift)} Se preferir algo clássico, a camisa polo Pima também é uma ótima opção. Quer fechar um deles?`;
  }

  return `Posso te ajudar com os produtos do ${MAGAZINE_STORE_INFO.name}: perfumes pocket de ${MAGAZINE_STORE_INFO.pocketPerfumeSize} (a partir de ${formatBRL(Math.min(...perfumes.map((p) => p.price)))}) e ${MAGAZINE_STORE_INFO.clothing}. Quer ver os perfumes, as camisas ou o catálogo completo?`;
}

function musicaReply(): string {
  return 'Na Nossa Música você conta sua história, escolhe o cenário e cria uma homenagem musical personalizada para quem você ama. Quer começar sua música agora?';
}

function conteudoReply(): string {
  return 'O Criador de Conteúdo da Ventura ajuda com textos, legendas, roteiros e materiais de divulgação dos serviços da plataforma. Me diga o que você precisa criar.';
}

/** Motor local da Ventura IA: responde sem chamar nenhuma IA externa. */
export function generateLocalReply(
  brand: 'magazine' | 'musica' | 'conteudo',
  message: string,
  history: LocalHistoryItem[] = []
): string {
  if (brand === 'magazine') return magazineReply(message, history);
  if (brand === 'musica') return musicaReply();
  return conteudoReply();
}
