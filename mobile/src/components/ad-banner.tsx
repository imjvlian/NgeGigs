import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from './badge';

/**
 * Banner iklan AdMob yang ditempatkan di bagian bawah layar.
 * Dibedakan dari Sponsored Task (native): ini adalah "IKLAN" / "ADS TASK"
 * dari jaringan iklan, bukan task dari advertiser NgeGig.
 *
 * Pengaturan:
 * - `unitId`: diambil dari EXPO_PUBLIC_ADMOB_BANNER_ID di .env
 * - Jika ID belum diatur, komponen render kosong (tidak ada iklan).
 */

export interface AdBannerProps {
  /** Ukuran banner. Default: BANNER (320x50). */
  size?: 'BANNER' | 'LARGE_BANNER' | 'MEDIUM_RECTANGLE' | 'FULL_BANNER' | 'LEADERBOARD';
}

const sizeMap: Record<string, BannerAdSize> = {
  BANNER: BannerAdSize.BANNER,
  LARGE_BANNER: BannerAdSize.LARGE_BANNER,
  MEDIUM_RECTANGLE: BannerAdSize.MEDIUM_RECTANGLE,
  FULL_BANNER: BannerAdSize.FULL_BANNER,
  LEADERBOARD: BannerAdSize.LEADERBOARD,
};

export function AdBanner({ size = 'BANNER' }: AdBannerProps) {
  const unitId = process.env.EXPO_PUBLIC_ADMOB_BANNER_ID;

  // Jika belum dikonfigurasi, render placeholder kosong agar tidak macet.
  if (!unitId) {
    return <View style={[styles.container, styles.placeholder]} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.adLabelRow}>
        <Badge label="IKLAN" variant="warning" />
        <Text style={styles.adLabelSubtitle}>
          Iklan dari jaringan pengiklan, bukan task NgeGig.
        </Text>
      </View>
      <BannerAd
        unitId={unitId}
        size={sizeMap[size]}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true, // cocok untuk pengguna Indonesia tanpa konsentensi iklan personal
        }}
        onAdLoaded={() => {
          // Banner berhasil dimuat
        }}
        onAdFailedToLoad={(error) => {
          // Jangan tampilkan error ke pengguna; iklan gagal dimuat adalah normal
          // eslint-disable-next-line no-console
          console.warn('AdMob banner failed to load:', error);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
  },
  placeholder: {
    height: 50,
  },
  adLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  adLabelSubtitle: {
    fontSize: 10,
    lineHeight: 14,
    color: '#A3A3A3',
  },
});
