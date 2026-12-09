export type UiLanguage =
  | 'en'
  | 'it'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'ru'
  | 'ar'
  | 'ca'
  | 'sq'
  | 'sl'
  | 'lt';

export type IngredientCategory =
  | 'sugars'
  | 'sugar_alcohols'
  | 'starches'
  | 'flours'
  | 'grains'
  | 'allergens'
  | 'dairy'
  | 'nuts'
  | 'fruits'
  | 'vegetables'
  | 'herbs'
  | 'meat'
  | 'fish'
  | 'additives'
  | 'oils'
  | 'other';

export interface Ingredient {
  id: string;
  category: IngredientCategory;
  labels: Partial<Record<UiLanguage | 'en', string>>;
  aliases?: string[];
}

/** One person under an account (parent, child, partner) with their own avoid-list */
export interface FamilyProfile {
  id: string;
  displayName: string;
  createdAt: string;
}

/** Signed-in state: one account, one active family profile */
export interface UserSession {
  email: string;
  userId: string;
  accountNickname: string;
  activeProfileId: string;
  activeProfileName: string;
  uiLanguage: UiLanguage;
  /** Guest mode: session lives in memory only; cleared when the app closes */
  isGuest?: boolean;
}

export interface ScanResult {
  barcode: string;
  productName: string;
  ingredientsText: string;
  safe: boolean;
  matched: MatchedIngredient[];
  /** Traces / "may contain" hits from OFF traces_tags */
  mayContain?: MatchedIngredient[];
  unknown?: string[];
  /** Why we could not confidently say SAFE */
  unknownReason?: 'no_avoid_list' | 'no_ingredients' | 'product_not_found' | 'network_error';
  /** How many avoid-list items were checked */
  avoidCount?: number;
  /** Offer manual paste of label ingredients */
  needsManualIngredients?: boolean;
  /** Per-100g nutrition from Open Food Facts (when available) */
  nutrition?: ProductNutrition;
  /** Heuristic FODMAP presence from ingredients (not quantitative) */
  fodmap?: FodmapRow[];
}

export type FodmapGroupId =
  | 'lactose'
  | 'fructose'
  | 'fructans'
  | 'gos'
  | 'sorbitol'
  | 'mannitol';

/** Heuristic load cue when a FODMAP group is present on the label. */
export type FodmapLevel = 'high' | 'moderate' | 'low';

export type FodmapStatus = FodmapLevel | 'not_detected' | 'unknown';

export interface FodmapRow {
  group: FodmapGroupId;
  status: FodmapStatus;
  /** Same as status when status is a level; kept for callers that prefer an explicit field. */
  level?: FodmapLevel;
  matchedTerm?: string;
}

/** Simplified per-100g nutrition for scan UI (diabetes-aware highlights). */
export interface ProductNutrition {
  energyKcal?: number;
  carbohydratesG?: number;
  sugarsG?: number;
  fatG?: number;
  proteinsG?: number;
  saltG?: number;
  fiberG?: number;
  /** EU-style “high sugars” (~>12.5 g/100g) or OFF nutrient level */
  highSugars?: boolean;
  /** Elevated carbs for diabetes awareness (~≥30 g/100g) */
  highCarbs?: boolean;
}

export interface MatchedIngredient {
  id: string;
  label: string;
  matchedTerm: string;
}

export interface ProductLookup {
  found: boolean;
  name: string;
  ingredientsText: string;
  /** Open Food Facts allergen tags e.g. en:milk */
  allergenTags?: string[];
  /** Open Food Facts ingredient tags (may include long free-text tags) */
  ingredientTags?: string[];
  /** Open Food Facts traces / may-contain tags */
  traceTags?: string[];
  /** Open Food Facts category tags e.g. en:kefir, en:yogurts */
  categoryTags?: string[];
  nutrition?: ProductNutrition;
  /** Fetch failed (timeout/network) rather than a clean 404 */
  networkError?: boolean;
}
