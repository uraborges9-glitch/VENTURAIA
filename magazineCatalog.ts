export interface MagazineProduct {
  id: string;
  kind: 'perfume' | 'roupa';
  subcategoria:
    | 'perfume'
    | 'calca_jeans'
    | 'camisa_blusa_feminina'
    | 'lingerie'
    | 'vestido_comportado'
    | 'tenis';
  name: string;
  inspiredBy: string;
  notes: string[];
  price: number;
  size: string;
  keywords: string[];
  badge?: string;
}

export const MAGAZINE_PRODUCTS: MagazineProduct[] = [
  {
    id: 'prod-perfume-001',
    kind: 'perfume',
    subcategoria: 'perfume',
    name: 'Ventura Nº 07 Âmbar Noir',
    inspiredBy: 'Black Orchid',
    notes: ['trufa negra', 'patchouli', 'baunilha'],
    price: 49.9,
    size: '15 ml',
    keywords: ['ambar', 'âmbar', 'noir', 'black orchid', 'perfume', 'amadeirado', 'intenso'],
    badge: 'Mais pedido',
  },
  {
    id: 'prod-perfume-002',
    kind: 'perfume',
    subcategoria: 'perfume',
    name: 'Ventura Nº 12 Rosa Imperial',
    inspiredBy: 'Miss Dior',
    notes: ['peônia', 'rosa-de-maio', 'almíscar branco'],
    price: 47.9,
    size: '15 ml',
    keywords: ['rosa', 'imperial', 'miss dior', 'perfume', 'floral', 'feminino'],
    badge: 'Presente ideal',
  },
  {
    id: 'prod-jeans-001',
    kind: 'roupa',
    subcategoria: 'calca_jeans',
    name: 'Calça Jeans Ventura Premium Indigo',
    inspiredBy: 'Denim Elastano Conforto',
    notes: ['cintura anatômica', 'lavagem clássica', 'costura reforçada'],
    price: 189.9,
    size: '36 ao 48',
    keywords: ['calça', 'calca', 'jeans', 'indigo', 'roupa', 'vestuário'],
  },
  {
    id: 'prod-blusa-001',
    kind: 'roupa',
    subcategoria: 'camisa_blusa_feminina',
    name: 'Camisa & Blusa Feminina Ventura Seda Touch',
    inspiredBy: 'Alfaiataria Leve',
    notes: ['caimento fluido', 'toque macio', 'acabamento fino'],
    price: 139.9,
    size: 'P ao GG',
    keywords: ['camisa', 'blusa', 'feminina', 'roupa', 'vestuário'],
  },
  {
    id: 'prod-lingerie-001',
    kind: 'roupa',
    subcategoria: 'lingerie',
    name: 'Conjunto Lingerie Ventura Renda Delicada',
    inspiredBy: 'Microfibra & Renda Francesa',
    notes: ['alta sustentação', 'forro 100% algodão', 'conforto diário'],
    price: 119.9,
    size: 'P ao GG',
    keywords: ['lingerie', 'íntima', 'intima', 'renda', 'roupa'],
  },
  {
    id: 'prod-vestido-001',
    kind: 'roupa',
    subcategoria: 'vestido_comportado',
    name: 'Vestido Comportado Midi Ventura Elegância',
    inspiredBy: 'Viscolycra & Crepe Estruturado',
    notes: ['comprimento midi', 'decote discreto', 'não marca'],
    price: 219.9,
    size: 'P ao GG',
    keywords: ['vestido', 'comportado', 'midi', 'roupa', 'vestuário'],
  },
  {
    id: 'prod-tenis-001',
    kind: 'roupa',
    subcategoria: 'tenis',
    name: 'Tênis Casual Ventura Urban Confort',
    inspiredBy: 'Palmilha Anatômica Soft',
    notes: ['solado antiderrapante', 'leveza', 'design versátil'],
    price: 249.9,
    size: '34 ao 43',
    keywords: ['tênis', 'tenis', 'calçado', 'calcado', 'roupa'],
  },
];

export const MAGAZINE_STORE_INFO = {
  name: 'Magazine Ventura',
  pocketPerfumePrice: 59.9,
  pocketPerfumeSize: '15 ml',
  clothing: 'calça jeans, camisa/blusas femininas, lingerie, vestidos comportados e tênis',
};

export function formatBRL(value: number): string {
  const [intPart, decPart] = value.toFixed(2).split('.');
  return `R$ ${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decPart}`;
}
