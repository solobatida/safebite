import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Pressable,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter, useFocusEffect, Stack } from 'expo-router';
import { ScanResultCard } from '@/components/ScanResultCard';
import { WebBarcodeScanner } from '@/components/WebBarcodeScanner';
import { PrimaryButton } from '@/components/PrimaryButton';
import { HeaderBackButton } from '@/components/HeaderBackButton';
import * as ImagePicker from 'expo-image-picker';
import { getSession, getAvoidList } from '@/lib/storage';
import { checkBarcode, checkIngredientsText } from '@/lib/productCheck';
import { extractIngredientsFromImage } from '@/lib/ocrIngredients';
import { t } from '@/i18n/translations';
import type { ScanResult, UiLanguage } from '@/types';
import { colors, spacing } from '@/constants/theme';
import { FEATURES } from '@/constants/features';
import { fonts } from '@/constants/fonts';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [lang, setLang] = useState<UiLanguage>('en');
  const [avoidIds, setAvoidIds] = useState<string[]>([]);
  const [scanning, setScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [manualIngredients, setManualIngredients] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [lastCode, setLastCode] = useState('');
  const [profileName, setProfileName] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [torchOn, setTorchOn] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const session = await getSession();
          if (!session) {
            router.replace('/');
            return;
          }
          setLang(session.uiLanguage);
          setProfileName(session.activeProfileName);
          setAvoidIds(await getAvoidList());
        } catch (e) {
          Alert.alert(
            t(lang, 'error'),
            e instanceof Error ? e.message : t(lang, 'errorLoad')
          );
        }
      })();
      return () => setTorchOn(false);
    }, [router, lang])
  );

  const runCheck = useCallback(
    async (code: string) => {
      if (code === lastCode || loading) return;
      setLastCode(code);
      setLoading(true);
      setScanning(false);
      setTorchOn(false);
      setManualIngredients('');
      setScanError(null);
      try {
        const freshAvoid = await getAvoidList();
        setAvoidIds(freshAvoid);
        const res = await checkBarcode(code, freshAvoid, lang);
        if (!res) {
          setScanError(t(lang, 'productNotFound'));
          setScanning(true);
          setLastCode('');
          return;
        }
        if (res.unknownReason === 'network_error') {
          setScanError(t(lang, 'errorNetwork'));
          setResult(res);
          return;
        }
        setResult(res);
        if (res.unknown && res.unknown.length > 0 && !res.needsManualIngredients) {
          const term = res.unknown[0];
          Alert.alert(t(lang, 'unknownTerm'), t(lang, 'unknownPrompt', { term }), [
            { text: t(lang, 'skip'), style: 'cancel' },
            {
              text: t(lang, 'addUnknown'),
              onPress: () => router.push('/preferences'),
            },
          ]);
        }
      } catch (e) {
        setScanError(e instanceof Error ? e.message : t(lang, 'errorScan'));
        setLastCode('');
        setScanning(true);
      } finally {
        setLoading(false);
      }
    },
    [lang, lastCode, loading, router]
  );

  const runManualIngredients = useCallback(async () => {
    const text = manualIngredients.trim();
    if (text.length < 3) {
      Alert.alert(t(lang, 'error'), t(lang, 'errorMinChars'));
      return;
    }
    setLoading(true);
    setScanError(null);
    setScanning(false);
    setTorchOn(false);
    try {
      const freshAvoid = await getAvoidList();
      setAvoidIds(freshAvoid);
      const res = await checkIngredientsText(text, freshAvoid, lang, {
        barcode: lastCode || manualCode,
        productName: result?.productName || lastCode || manualCode || t(lang, 'manualIngredientsTitle'),
      });
      setResult(res);
    } catch (e) {
      setScanError(e instanceof Error ? e.message : t(lang, 'errorScan'));
    } finally {
      setLoading(false);
    }
  }, [manualIngredients, lang, lastCode, manualCode, result?.productName]);

  const runLabelPhoto = useCallback(async () => {
    if (ocrLoading || loading) return;
    try {
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      if (!cam.granted) {
        const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!lib.granted) {
          Alert.alert(t(lang, 'error'), t(lang, 'cameraPermission'));
          return;
        }
      }

      const picked = cam.granted
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.85,
            allowsEditing: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
            allowsEditing: true,
          });

      if (picked.canceled || !picked.assets?.[0]?.uri) return;

      setOcrLoading(true);
      setOcrProgress(0);
      setScanError(null);
      const text = await extractIngredientsFromImage(
        picked.assets[0].uri,
        lang,
        setOcrProgress
      );
      setManualIngredients(text);
      setScanning(false);
      setTorchOn(false);
      setLoading(true);
      try {
        const freshAvoid = await getAvoidList();
        setAvoidIds(freshAvoid);
        const res = await checkIngredientsText(text, freshAvoid, lang, {
          barcode: lastCode || manualCode,
          productName: result?.productName || lastCode || manualCode || t(lang, 'manualIngredientsPhoto'),
        });
        setResult(res);
      } catch (e) {
        setScanError(e instanceof Error ? e.message : t(lang, 'errorScan'));
      } finally {
        setLoading(false);
      }
    } catch (e) {
      const msg =
        e instanceof Error && e.message === 'OCR_EMPTY'
          ? t(lang, 'ocrEmpty')
          : t(lang, 'ocrError');
      Alert.alert(t(lang, 'error'), msg);
    } finally {
      setOcrLoading(false);
      setOcrProgress(0);
    }
  }, [ocrLoading, loading, lang, lastCode, manualCode, result?.productName]);

  const isWeb = Platform.OS === 'web';
  const canUseNativeCamera = !isWeb && permission?.granted;
  const showLabelFallback = scanning || Boolean(result?.needsManualIngredients) || Boolean(scanError);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/preferences');
  };

  const scanHeader = (
    <Stack.Screen
      options={{
        title: t(lang, 'navScan'),
        headerLeft: () => (
          <HeaderBackButton onPress={goBack} accessibilityLabel={t(lang, 'navPreferences')} />
        ),
      }}
    />
  );

  if (!isWeb && !permission?.granted) {
    return (
      <View style={styles.center}>
        {scanHeader}
        <Text style={styles.hint}>{t(lang, 'cameraPermission')}</Text>
        <PrimaryButton label={t(lang, 'allowCamera')} onPress={requestPermission} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {scanHeader}
      {FEATURES.familyProfiles && profileName ? (
        <Text style={styles.profileBanner}>{t(lang, 'scanForProfile', { name: profileName })}</Text>
      ) : null}

      {canUseNativeCamera && scanning && (
        <View style={styles.cameraWrap}>
          <CameraView
            style={styles.camera}
            enableTorch={torchOn}
            barcodeScannerSettings={{
              barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
            }}
            onBarcodeScanned={({ data }) => runCheck(data)}
          />
          <Pressable
            style={[styles.torchBtn, torchOn && styles.torchBtnOn]}
            onPress={() => setTorchOn((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={torchOn ? t(lang, 'torchOff') : t(lang, 'torchOn')}
          >
            <Text style={styles.torchBtnText}>
              {torchOn ? t(lang, 'torchOff') : t(lang, 'torchOn')}
            </Text>
          </Pressable>
        </View>
      )}

      {canUseNativeCamera && scanning ? (
        <Text style={styles.lightTip}>{t(lang, 'scanLightTip')}</Text>
      ) : null}

      {isWeb && scanning ? (
        <WebBarcodeScanner
          active={scanning && !loading}
          onScan={runCheck}
          hint={t(lang, 'webScanHint')}
        />
      ) : null}

      {isWeb && scanning ? (
        <Text style={styles.lightTip}>{t(lang, 'scanLightTip')}</Text>
      ) : null}

      {isWeb ? (
        <View style={styles.webBox}>
          <TextInput
            style={styles.input}
            placeholder={t(lang, 'barcodePlaceholder')}
            value={manualCode}
            onChangeText={setManualCode}
            keyboardType="number-pad"
          />
          <PrimaryButton
            label={t(lang, 'checkProduct')}
            onPress={() => manualCode && runCheck(manualCode)}
          />
        </View>
      ) : null}

      {loading && <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 12 }} />}

      {scanError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{scanError}</Text>
          <PrimaryButton
            label={t(lang, 'retry')}
            onPress={() => {
              const code = lastCode || manualCode;
              setScanError(null);
              setLastCode('');
              if (code) runCheck(code);
              else setScanning(true);
            }}
            style={{ marginTop: spacing.sm }}
          />
        </View>
      ) : null}

      {result && <ScanResultCard result={result} lang={lang} />}

      {showLabelFallback ? (
        <View style={styles.manualBox}>
          <Text style={styles.manualTitle}>
            {result?.needsManualIngredients
              ? t(lang, 'manualIngredientsTitle')
              : t(lang, 'labelPhotoTitle')}
          </Text>
          <Text style={styles.manualHint}>
            {result?.needsManualIngredients
              ? t(lang, 'manualIngredientsPhotoHint')
              : t(lang, 'labelPhotoAlwaysHint')}
          </Text>
          <PrimaryButton
            label={
              ocrLoading
                ? t(lang, 'ocrReading', { pct: String(ocrProgress) })
                : t(lang, 'manualIngredientsPhoto')
            }
            onPress={runLabelPhoto}
            variant="secondary"
          />
          {ocrLoading ? (
            <ActivityIndicator style={{ marginTop: spacing.sm }} color={colors.primary} />
          ) : null}
          <TextInput
            style={styles.manualInput}
            placeholder={t(lang, 'manualIngredientsPlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={manualIngredients}
            onChangeText={setManualIngredients}
            multiline
            textAlignVertical="top"
            editable={!ocrLoading}
          />
          <PrimaryButton
            label={t(lang, 'manualIngredientsCheck')}
            onPress={runManualIngredients}
            style={{ marginTop: spacing.sm }}
          />
        </View>
      ) : null}

      {!scanning && (
        <PrimaryButton
          label={t(lang, 'scanAgain')}
          variant={result && !result.safe && !result.unknownReason ? 'danger' : 'primary'}
          onPress={() => {
            setResult(null);
            setLastCode('');
            setManualIngredients('');
            setScanError(null);
            setTorchOn(false);
            setScanning(true);
          }}
          style={{
            marginTop: spacing.md,
            marginBottom: spacing.xl,
            borderRadius: 14,
            ...(result?.safe && !result.unknownReason ? { backgroundColor: '#1FA855' } : null),
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md, paddingBottom: spacing.xl },
  profileBanner: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
    marginBottom: spacing.sm,
  },
  cameraWrap: {
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  camera: { flex: 1 },
  torchBtn: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  torchBtnOn: {
    backgroundColor: 'rgba(255, 196, 0, 0.9)',
  },
  torchBtnText: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  lightTip: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  center: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  hint: { color: colors.textMuted, marginBottom: spacing.md, lineHeight: 20 },
  webBox: { marginBottom: spacing.md },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.sm,
    fontSize: 16,
  },
  errorBox: {
    marginTop: spacing.md,
    backgroundColor: '#FFF5F5',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F5C2C2',
  },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
  },
  manualBox: {
    marginTop: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  manualTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  manualHint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  manualInput: {
    minHeight: 100,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: '#FAFBFA',
  },
});
