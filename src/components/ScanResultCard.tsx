import { View, Text, Image, StyleSheet } from 'react-native';
import type { FodmapGroupId, FodmapStatus, ScanResult, UiLanguage } from '@/types';
import { t, type TranslationKey } from '@/i18n/translations';
import { fonts } from '@/constants/fonts';
import { colors, spacing } from '@/constants/theme';
import { stripOffMarkup } from '@/lib/openFoodFacts';

const safeFace = require('../../assets/images/result-safe.png');
const unsafeFace = require('../../assets/images/result-unsafe.png');
const confetti = require('../../assets/images/result-confetti.png');

const FODMAP_LABEL_KEYS: Record<FodmapGroupId, TranslationKey> = {
  lactose: 'fodmapLactose',
  fructose: 'fodmapFructose',
  fructans: 'fodmapFructans',
  gos: 'fodmapGos',
  sorbitol: 'fodmapSorbitol',
  mannitol: 'fodmapMannitol',
};

function fodmapStatusLabel(lang: UiLanguage, status: FodmapStatus): string {
  if (status === 'high') return t(lang, 'fodmapHigh');
  if (status === 'moderate') return t(lang, 'fodmapModerate');
  if (status === 'low') return t(lang, 'fodmapLow');
  if (status === 'not_detected') return t(lang, 'fodmapNotDetected');
  return t(lang, 'fodmapUnknown');
}

function fodmapRank(status: FodmapStatus): number {
  if (status === 'high') return 0;
  if (status === 'moderate') return 1;
  if (status === 'low') return 2;
  if (status === 'unknown') return 3;
  return 4;
}

function isFodmapPresent(status: FodmapStatus): boolean {
  return status === 'high' || status === 'moderate' || status === 'low';
}

export function ScanResultCard({ result, lang }: { result: ScanResult; lang: UiLanguage }) {
  const inconclusive = Boolean(result.unknownReason);
  const ok = result.safe && !inconclusive;
  const count = result.matched.length;
  const cleanIngredients = stripOffMarkup(result.ingredientsText ?? '');
  const ingredientsPreview = cleanIngredients.slice(0, 220);
  const fodmapRows = result.fodmap ?? [];

  const mayContain = result.mayContain ?? [];
  const detail = (() => {
    if (result.unknownReason === 'no_avoid_list') return t(lang, 'resultNoAvoidList');
    if (result.unknownReason === 'no_ingredients') return t(lang, 'resultNoIngredients');
    if (result.unknownReason === 'product_not_found') return t(lang, 'resultProductNotFound');
    if (result.unknownReason === 'network_error') return t(lang, 'errorNetwork');
    if (ok) return t(lang, 'resultSafeDetail');
    if (count === 0 && mayContain.length > 0) {
      return t(lang, 'resultMayContainDetail', { count: String(mayContain.length) });
    }
    return t(lang, 'resultNotSafeDetail', { count: String(count) });
  })();

  return (
    <View style={styles.card}>
      <View style={styles.hero}>
        {!inconclusive ? (
          <Image source={confetti} style={styles.confetti} resizeMode="contain" />
        ) : null}
        <Image
          source={ok ? safeFace : unsafeFace}
          style={styles.face}
          accessibilityLabel={ok ? t(lang, 'resultSafe') : t(lang, 'resultNotSafe')}
        />
      </View>

      <Text style={styles.productName}>{result.productName}</Text>
      {!inconclusive ? <Text style={styles.productIs}>{t(lang, 'resultProductIs')}</Text> : null}
      <Text
        style={[
          styles.verdict,
          ok ? styles.safeText : inconclusive ? styles.warnText : styles.dangerText,
        ]}
      >
        {inconclusive ? '?' : ok ? t(lang, 'resultSafe') : t(lang, 'resultNotSafe')}
      </Text>
      <Text style={styles.detail}>{detail}</Text>

      {!ok && result.matched.length > 0 && (
        <View style={styles.matchedBox}>
          {result.matched.map((m) => (
            <Text key={m.id} style={styles.matchedItem}>
              {m.label}
            </Text>
          ))}
        </View>
      )}

      {!ok && mayContain.length > 0 && (
        <View style={styles.traceBox}>
          <Text style={styles.traceLabel}>{t(lang, 'resultMayContainLabel')}</Text>
          {mayContain.map((m) => (
            <Text key={`trace-${m.id}`} style={styles.traceItem}>
              {m.label}
            </Text>
          ))}
        </View>
      )}

      {ingredientsPreview ? (
        <View style={styles.ingredientsBox}>
          <Text style={styles.ingredientsLabel}>{t(lang, 'resultIngredientsLabel')}</Text>
          <Text style={styles.ingredientsText}>
            {ingredientsPreview}
            {cleanIngredients.length > 220 ? '…' : ''}
          </Text>
        </View>
      ) : null}

      {result.nutrition ? (
        <View style={styles.nutritionBox}>
          <View style={styles.nutritionHeader}>
            <Text style={styles.nutritionTitle}>{t(lang, 'nutritionTitle')}</Text>
            <Text style={styles.nutritionPer}>{t(lang, 'nutritionPer100g')}</Text>
          </View>

          {result.nutrition.highSugars ? (
            <Text style={styles.nutritionAlert}>{t(lang, 'nutritionHighSugar')}</Text>
          ) : null}
          {result.nutrition.highCarbs ? (
            <Text style={styles.nutritionAlertMuted}>{t(lang, 'nutritionHighCarbs')}</Text>
          ) : null}

          <View style={styles.nutritionTable}>
            {(
              [
                ['nutritionEnergy', result.nutrition.energyKcal, 'kcal', false],
                ['nutritionCarbs', result.nutrition.carbohydratesG, 'g', !!result.nutrition.highCarbs],
                ['nutritionSugars', result.nutrition.sugarsG, 'g', !!result.nutrition.highSugars],
                ['nutritionFat', result.nutrition.fatG, 'g', false],
                ['nutritionProtein', result.nutrition.proteinsG, 'g', false],
                ['nutritionFiber', result.nutrition.fiberG, 'g', false],
                ['nutritionSalt', result.nutrition.saltG, 'g', false],
              ] as const
            ).map(([key, value, unit, highlight]) => {
              if (value == null) return null;
              const rounded =
                unit === 'kcal' ? Math.round(value) : Math.round(value * 10) / 10;
              return (
                <View
                  key={key}
                  style={[styles.nutritionRow, highlight ? styles.nutritionRowHot : null]}
                >
                  <Text
                    style={[styles.nutritionLabel, highlight ? styles.nutritionLabelHot : null]}
                  >
                    {t(lang, key)}
                  </Text>
                  <Text
                    style={[styles.nutritionValue, highlight ? styles.nutritionValueHot : null]}
                  >
                    {rounded} {unit}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.nutritionNote}>{t(lang, 'nutritionDiabetesNote')}</Text>
        </View>
      ) : null}

      {fodmapRows.length > 0 ? (
        <View style={styles.fodmapBox}>
          <Text style={styles.fodmapTitle}>{t(lang, 'fodmapTitle')}</Text>
          <Text style={styles.fodmapHint}>{t(lang, 'fodmapHint')}</Text>
          <View style={styles.fodmapTable}>
            {[...fodmapRows]
              .sort((a, b) => fodmapRank(a.status) - fodmapRank(b.status))
              .map((row) => (
                <View
                  key={row.group}
                  style={[
                    styles.fodmapRow,
                    row.status === 'high'
                      ? styles.fodmapRowHigh
                      : row.status === 'moderate'
                        ? styles.fodmapRowMod
                        : row.status === 'low'
                          ? styles.fodmapRowLow
                          : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.fodmapLabel,
                      isFodmapPresent(row.status) ? styles.fodmapLabelHot : null,
                    ]}
                  >
                    {t(lang, FODMAP_LABEL_KEYS[row.group])}
                  </Text>
                  <Text
                    style={[
                      styles.fodmapStatus,
                      row.status === 'high'
                        ? styles.fodmapHigh
                        : row.status === 'moderate'
                          ? styles.fodmapModerate
                          : row.status === 'low'
                            ? styles.fodmapLow
                            : row.status === 'not_detected'
                              ? styles.fodmapClear
                              : styles.fodmapUnknown,
                    ]}
                  >
                    {fodmapStatusLabel(lang, row.status)}
                  </Text>
                </View>
              ))}
          </View>
          <Text style={styles.fodmapNote}>{t(lang, 'fodmapDisclaimer')}</Text>
        </View>
      ) : null}

      <Text style={styles.disclaimer}>{t(lang, 'disclaimer')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderRadius: 24,
    alignItems: 'center',
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  hero: {
    width: '100%',
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  confetti: {
    position: 'absolute',
    width: '100%',
    height: 88,
    top: 4,
  },
  face: {
    width: 84,
    height: 84,
    zIndex: 1,
  },
  productName: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  productIs: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    textAlign: 'center',
  },
  verdict: {
    fontSize: 28,
    fontFamily: fonts.extrabold,
    textAlign: 'center',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  safeText: { color: '#1FA855' },
  dangerText: { color: '#E53935' },
  warnText: { color: '#C47F00' },
  detail: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 20,
    paddingHorizontal: spacing.sm,
  },
  matchedBox: {
    marginTop: spacing.md,
    width: '100%',
    alignItems: 'center',
    backgroundColor: colors.dangerBg,
    borderRadius: 14,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  matchedItem: {
    fontSize: 16,
    fontFamily: fonts.semibold,
    color: colors.danger,
    textAlign: 'center',
    marginBottom: 6,
  },
  traceBox: {
    marginTop: spacing.sm,
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#FFF8E8',
    borderRadius: 14,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  traceLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: '#C47F00',
    marginBottom: 6,
    textAlign: 'center',
  },
  traceItem: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: '#C47F00',
    textAlign: 'center',
    marginBottom: 4,
  },
  ingredientsBox: {
    marginTop: spacing.md,
    width: '100%',
    backgroundColor: '#F4F7F5',
    borderRadius: 12,
    padding: spacing.md,
  },
  ingredientsLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.textMuted,
    marginBottom: 4,
  },
  ingredientsText: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.text,
    lineHeight: 17,
  },
  nutritionBox: {
    marginTop: spacing.md,
    width: '100%',
    backgroundColor: '#F7F4EF',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E8DFD2',
  },
  nutritionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  nutritionTitle: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.text,
  },
  nutritionPer: {
    fontSize: 11,
    fontFamily: fonts.regular,
    color: colors.textMuted,
  },
  nutritionAlert: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: '#B45309',
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 6,
    lineHeight: 16,
  },
  nutritionAlertMuted: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: '#92400E',
    marginBottom: spacing.sm,
    lineHeight: 16,
  },
  nutritionTable: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.white,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EEE7DC',
  },
  nutritionRowHot: {
    backgroundColor: '#FFF7ED',
  },
  nutritionLabel: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.text,
    flex: 1,
    paddingRight: 8,
  },
  nutritionLabelHot: {
    fontFamily: fonts.semibold,
    color: '#9A3412',
  },
  nutritionValue: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.text,
  },
  nutritionValueHot: {
    color: '#C2410C',
  },
  nutritionNote: {
    marginTop: spacing.sm,
    fontSize: 10,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    lineHeight: 14,
  },
  fodmapBox: {
    marginTop: spacing.md,
    width: '100%',
    backgroundColor: '#F3F6FA',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#D9E2EC',
  },
  fodmapTitle: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  fodmapHint: {
    fontSize: 11,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: spacing.sm,
  },
  fodmapTable: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.white,
  },
  fodmapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E4EBF2',
    gap: 8,
  },
  fodmapRowHigh: {
    backgroundColor: '#FEF2F2',
  },
  fodmapRowMod: {
    backgroundColor: '#FFF7ED',
  },
  fodmapRowLow: {
    backgroundColor: '#FFFBEB',
  },
  fodmapLabel: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.text,
    flex: 1,
  },
  fodmapLabelHot: {
    fontFamily: fonts.semibold,
  },
  fodmapStatus: {
    fontSize: 11,
    fontFamily: fonts.semibold,
    textAlign: 'right',
    maxWidth: '45%',
  },
  fodmapHigh: { color: '#B91C1C' },
  fodmapModerate: { color: '#C2410C' },
  fodmapLow: { color: '#A16207' },
  fodmapClear: { color: '#1FA855' },
  fodmapUnknown: { color: '#6B7280' },
  fodmapNote: {
    marginTop: spacing.sm,
    fontSize: 10,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    lineHeight: 14,
  },
  disclaimer: {
    fontSize: 11,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 15,
  },
});
