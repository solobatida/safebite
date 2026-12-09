import { SEED_INGREDIENTS } from '@/data/ingredients.seed';
import { getAllTerms, normalize } from '@/lib/ingredients';
import type { FodmapGroupId, FodmapLevel, FodmapRow, FodmapStatus } from '@/types';

type CatalogCue = { group: FodmapGroupId; level: FodmapLevel };

/**
 * Catalog ingredient → one or more FODMAP groups + heuristic level (not Monash lab grams).
 * Serving size still matters — especially almonds (low in tiny serves, higher in large).
 */
const CATALOG_CUES: Record<string, CatalogCue | CatalogCue[]> = {
  // Lactose — butter intentionally omitted (usually negligible)
  lactose: { group: 'lactose', level: 'high' },
  milk: { group: 'lactose', level: 'high' },
  'milk-powder': { group: 'lactose', level: 'high' },
  whey: { group: 'lactose', level: 'high' },
  buttermilk: { group: 'lactose', level: 'high' },
  cream: { group: 'lactose', level: 'moderate' },
  cheese: { group: 'lactose', level: 'moderate' },
  'cheese-powder': { group: 'lactose', level: 'moderate' },
  'milk-protein': { group: 'lactose', level: 'low' },

  // Fructose
  fructose: { group: 'fructose', level: 'high' },
  honey: { group: 'fructose', level: 'high' },
  'agave-syrup': { group: 'fructose', level: 'high' },
  apple: { group: 'fructose', level: 'moderate' },
  mango: { group: 'fructose', level: 'moderate' },
  pear: { group: 'fructose', level: 'moderate' },

  // Fructans
  fructans: { group: 'fructans', level: 'high' },
  inulin: { group: 'fructans', level: 'high' },
  onion: { group: 'fructans', level: 'high' },
  garlic: { group: 'fructans', level: 'high' },
  'onion-powder': { group: 'fructans', level: 'high' },
  'garlic-powder': { group: 'fructans', level: 'high' },
  shallot: { group: 'fructans', level: 'high' },
  leek: { group: 'fructans', level: 'high' },
  wheat: { group: 'fructans', level: 'high' },
  'wheat-flour': { group: 'fructans', level: 'high' },
  'whole-wheat-flour': { group: 'fructans', level: 'high' },
  'bread-flour': { group: 'fructans', level: 'high' },
  'cake-flour': { group: 'fructans', level: 'moderate' },
  semolina: { group: 'fructans', level: 'high' },
  'wheat-starch': { group: 'fructans', level: 'moderate' },
  gluten: { group: 'fructans', level: 'moderate' },
  rye: { group: 'fructans', level: 'high' },
  'rye-flour': { group: 'fructans', level: 'high' },
  barley: { group: 'fructans', level: 'high' },
  'barley-flour': { group: 'fructans', level: 'high' },
  'barley-malt': { group: 'fructans', level: 'moderate' },

  // GOS — walnut / hazelnut / pecan stay unmapped (typically low)
  chickpea: { group: 'gos', level: 'high' },
  'chickpea-flour': { group: 'gos', level: 'high' },
  lentil: { group: 'gos', level: 'high' },
  'lupin-flour': { group: 'gos', level: 'high' },
  'soy-flour': { group: 'gos', level: 'high' },
  cashew: { group: 'gos', level: 'high' },
  // Pistachio → fructans + GOS
  pistachio: [
    { group: 'fructans', level: 'high' },
    { group: 'gos', level: 'high' },
  ],
  soy: { group: 'gos', level: 'moderate' },
  pea: { group: 'gos', level: 'moderate' },
  almond: { group: 'gos', level: 'moderate' },
  'almond-flour': { group: 'gos', level: 'moderate' },

  // Macadamia → fructans (not GOS)
  macadamia: { group: 'fructans', level: 'moderate' },

  // Sorbitol / polyols
  sorbitol: { group: 'sorbitol', level: 'high' },
  polyols: { group: 'sorbitol', level: 'high' },
  xylitol: { group: 'sorbitol', level: 'high' },
  maltitol: { group: 'sorbitol', level: 'high' },
  peach: { group: 'sorbitol', level: 'moderate' },
  plum: { group: 'sorbitol', level: 'moderate' },
  cherry: { group: 'sorbitol', level: 'moderate' },
  avocado: { group: 'sorbitol', level: 'moderate' },

  // Mannitol
  mannitol: { group: 'mannitol', level: 'high' },
  mushroom: { group: 'mannitol', level: 'moderate' },
  cauliflower: { group: 'mannitol', level: 'moderate' },
};

type ExtraBucket = { level: FodmapLevel; terms: string[] };

/** Free-text cues when catalog coverage is thin. */
const EXTRA_TERMS: Record<FodmapGroupId, ExtraBucket[]> = {
  lactose: [
    {
      level: 'high',
      terms: [
        'lactose',
        'lactosa',
        'lattosio',
        'laktose',
        'milk solids',
        'solidos lacteos',
        'solidos lacticos',
        'suero de leche',
        'lactoserum',
      ],
    },
  ],
  fructose: [
    {
      level: 'high',
      terms: [
        'fructose',
        'fructosa',
        'fruttosio',
        'high fructose',
        'hfcs',
        'jarabe de maiz',
        'sirop de glucose fructose',
        'invert sugar',
        'azucar invertido',
      ],
    },
  ],
  fructans: [
    {
      level: 'high',
      terms: [
        'fructan',
        'fructanos',
        'oligofructose',
        'fructooligosaccharide',
        'fructo-oligosaccharide',
        'inulin',
        'inulina',
        'chicory root',
        'raiz de achicoria',
        'onion',
        'cebolla',
        'garlic',
        'ajo',
        'shallot',
        'chalota',
        'leek',
        'puerro',
        'wheat',
        'trigo',
        'whole wheat',
        'trigo integral',
      ],
    },
    {
      level: 'high',
      terms: ['pistachio', 'pistacho', 'pistachos', 'pistache', 'pistaches'],
    },
    {
      level: 'moderate',
      terms: [
        'macadamia',
        'macadamias',
        'nuez de macadamia',
        'nueces de macadamia',
        'noix de macadamia',
      ],
    },
  ],
  gos: [
    {
      level: 'high',
      terms: [
        'galacto-oligosaccharide',
        'galactooligosaccharide',
        'chickpea',
        'garbanzo',
        'ceci',
        'lentil',
        'lenteja',
        'lentejas',
        'alubia',
        'alubias',
        'judia',
        'judias',
        'cashew',
        'anacardo',
        'anacardos',
        'pistachio',
        'pistacho',
        'pistachos',
        'pistache',
        'pistaches',
      ],
    },
    {
      level: 'moderate',
      terms: [
        'pea protein',
        'proteina de guisante',
        'proteina de soja',
        'soy protein',
        'soya protein',
        'tofu',
        'edamame',
        'almond',
        'almendra',
        'almendras',
        'ametlla',
        'mandorla',
      ],
    },
  ],
  sorbitol: [
    {
      level: 'high',
      terms: [
        'sorbitol',
        'e420',
        'xylitol',
        'e967',
        'maltitol',
        'e965',
        'isomalt',
        'e953',
        'polyol',
        'polioles',
        'polioli',
      ],
    },
    {
      level: 'moderate',
      terms: ['apple', 'manzana', 'pear', 'pera'],
    },
  ],
  mannitol: [
    {
      level: 'high',
      terms: ['mannitol', 'manitol', 'e421'],
    },
  ],
};

const LACTOSE_FREE_CUES = [
  'lactose free',
  'lactose-free',
  'sin lactosa',
  '0 lactosa',
  'sans lactose',
  'senza lattosio',
  'ohne laktose',
  'laktosefrei',
  'sem lactose',
].map(normalize);

const TERM_BLOCKLIST = new Set(
  [
    'flour',
    'farine',
    'harina',
    'farina',
    'miell',
    'moka',
    'oil',
    'aceite',
    'huile',
    'olio',
    'salt',
    'sal',
    'sugar',
    'azucar',
    'sucre',
    'dairy',
    'dairy products',
    'lacteos',
    'soy lecithin',
    'soya lecithin',
    'lecitina de soja',
    'lecitina di soia',
    'e322',
    'all',
    'mel',
    'fos',
    'gos',
    'ble',
    // Butter / ghee usually low lactose — do not cue from free text alone
    'butter',
    'mantequilla',
    'manteca',
    'beurre',
    'burro',
    'ghee',
  ].map(normalize)
);

export const FODMAP_GROUP_ORDER: FodmapGroupId[] = [
  'lactose',
  'fructose',
  'fructans',
  'gos',
  'sorbitol',
  'mannitol',
];

const LEVEL_RANK: Record<FodmapLevel, number> = {
  high: 3,
  moderate: 2,
  low: 1,
};

type TermEntry = { term: string; level: FodmapLevel };

function isUsefulTerm(term: string): boolean {
  if (!term || term.length < 3) return false;
  if (TERM_BLOCKLIST.has(term)) return false;
  if (/lecithin|lecitina/.test(term)) return false;
  return true;
}

function containsTerm(haystack: string, term: string): boolean {
  if (!term || !haystack || !isUsefulTerm(term)) return false;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[\\s,;:()/\\-_])${escaped}([\\s,;:.)/\\-_]|$)`, 'iu');
  return re.test(haystack);
}

function buildTermIndex(): Map<FodmapGroupId, TermEntry[]> {
  const map = new Map<FodmapGroupId, TermEntry[]>();
  for (const g of FODMAP_GROUP_ORDER) map.set(g, []);

  for (const g of FODMAP_GROUP_ORDER) {
    const bucket = map.get(g)!;
    for (const block of EXTRA_TERMS[g] ?? []) {
      for (const raw of block.terms) {
        const term = normalize(raw);
        if (isUsefulTerm(term)) bucket.push({ term, level: block.level });
      }
    }
  }

  for (const ing of SEED_INGREDIENTS) {
    const rawCues = CATALOG_CUES[ing.id];
    if (!rawCues) continue;
    const cues = Array.isArray(rawCues) ? rawCues : [rawCues];
    for (const cue of cues) {
      const bucket = map.get(cue.group)!;
      for (const raw of getAllTerms(ing)) {
        const term = normalize(raw);
        if (isUsefulTerm(term)) bucket.push({ term, level: cue.level });
      }
    }
  }

  for (const g of FODMAP_GROUP_ORDER) {
    const byTerm = new Map<string, FodmapLevel>();
    for (const entry of map.get(g) ?? []) {
      const prev = byTerm.get(entry.term);
      if (!prev || LEVEL_RANK[entry.level] > LEVEL_RANK[prev]) {
        byTerm.set(entry.term, entry.level);
      }
    }
    const merged: TermEntry[] = [...byTerm.entries()].map(([term, level]) => ({
      term,
      level,
    }));
    // Stronger / longer first
    merged.sort(
      (a, b) =>
        LEVEL_RANK[b.level] - LEVEL_RANK[a.level] ||
        b.term.length - a.term.length ||
        a.term.localeCompare(b.term)
    );
    map.set(g, merged);
  }
  return map;
}

const TERM_INDEX = buildTermIndex();

function isLactoseFreeLabel(haystack: string): boolean {
  return LACTOSE_FREE_CUES.some((cue) => haystack.includes(cue));
}

/**
 * Heuristic FODMAP screen from label text (+ optional OFF tags).
 * Levels are presence cues only — not quantitative Monash values.
 */
export function analyzeFodmap(
  ingredientsText: string,
  extraTags: string[] = []
): FodmapRow[] {
  const text = stripForFodmap(ingredientsText);
  const haystack = normalize([text, ...extraTags].filter(Boolean).join(' '));

  if (haystack.length < 3) {
    return FODMAP_GROUP_ORDER.map((group) => ({
      group,
      status: 'unknown' as FodmapStatus,
    }));
  }

  const lactoseFree = isLactoseFreeLabel(haystack);

  return FODMAP_GROUP_ORDER.map((group) => {
    if (group === 'lactose' && lactoseFree) {
      return { group, status: 'not_detected' as FodmapStatus };
    }

    const entries = TERM_INDEX.get(group) ?? [];
    let best: TermEntry | undefined;
    for (const entry of entries) {
      if (!containsTerm(haystack, entry.term)) continue;
      if (!best || LEVEL_RANK[entry.level] > LEVEL_RANK[best.level]) {
        best = entry;
      }
      // Already sorted strongest-first; first hit is enough if we only need any,
      // but we keep scanning for a stronger level on another term.
      if (best.level === 'high') break;
    }

    if (!best) {
      return { group, status: 'not_detected' as FodmapStatus };
    }

    return {
      group,
      status: best.level,
      matchedTerm: best.term,
      level: best.level,
    };
  });
}

function stripForFodmap(raw: string): string {
  return raw
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&');
}
