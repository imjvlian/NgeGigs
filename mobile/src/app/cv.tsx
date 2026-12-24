import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';

import { Badge, PrimaryButton, Screen, SecondaryButton } from '@/components';
import { Spacing } from '@/constants/theme';
import { formatFileSize } from '@/services/proof-service';
import { cvStore, type CvFile } from '@/storage/cv-store';
import { colors, typography } from '@/theme';
import { formatDateID } from '@/utils/format';

const MAX_CV_BYTES = 5 * 1024 * 1024;

interface CvFormFields {
  fullName: string;
  title: string;
  phone: string;
  email: string;
  summary: string;
  experience: string;
  education: string;
  skills: string;
}

const EMPTY_FIELDS: CvFormFields = {
  fullName: '',
  title: '',
  phone: '',
  email: '',
  summary: '',
  experience: '',
  education: '',
  skills: '',
};

const COMPLETENESS_KEYS: (keyof CvFormFields)[] = [
  'fullName',
  'title',
  'phone',
  'email',
  'summary',
  'experience',
  'education',
  'skills',
];

/**
 * Halaman CV / Resume (gaya Indeed / Glints / JobStreet):
 * file PDF terpasang + formulir data diri + pratinjau langsung.
 * CV ini dipakai saat melamar lowongan kerja.
 */
export default function CvScreen() {
  const [loading, setLoading] = useState(true);
  const [fields, setFields] = useState<CvFormFields>(EMPTY_FIELDS);
  const [cvFile, setCvFile] = useState<CvFile | null>(null);
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [successText, setSuccessText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([cvStore.getProfile(), cvStore.getFile()])
      .then(([profile, file]) => {
        if (cancelled) return;
        if (profile) {
          setFields({
            fullName: profile.fullName,
            title: profile.title ?? '',
            phone: profile.phone ?? '',
            email: profile.email ?? '',
            summary: profile.summary ?? '',
            experience: profile.experience ?? '',
            education: profile.education ?? '',
            skills: profile.skills ?? '',
          });
        }
        setCvFile(file);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = (key: keyof CvFormFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setSuccessText(null);
  };

  const completeness = Math.round(
    (COMPLETENESS_KEYS.filter((key) => fields[key].trim().length > 0).length /
      COMPLETENESS_KEYS.length) *
      100,
  );

  const handlePickFile = async () => {
    if (picking) return;
    setPicking(true);
    setErrorText(null);
    setSuccessText(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      if (asset.mimeType && asset.mimeType !== 'application/pdf') {
        setErrorText('File harus PDF ya.');
        return;
      }
      if (asset.size && asset.size > MAX_CV_BYTES) {
        setErrorText('File terlalu besar. Maksimal 5 MB ya.');
        return;
      }
      const saved = await cvStore.saveFile({
        fileName: asset.name,
        fileSizeBytes: asset.size ?? 0,
        sourceUri: asset.uri,
      });
      setCvFile(saved);
      setSuccessText('CV tersimpan.');
    } catch {
      setErrorText('Belum berhasil membuka file. Coba lagi ya.');
    } finally {
      setPicking(false);
    }
  };

  const handleRemoveFile = async () => {
    if (removing) return;
    setRemoving(true);
    setErrorText(null);
    setSuccessText(null);
    try {
      await cvStore.clearFile();
      setCvFile(null);
      setSuccessText('File CV dihapus.');
    } catch {
      setErrorText('Belum berhasil menghapus. Coba lagi ya.');
    } finally {
      setRemoving(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    if (fields.fullName.trim().length < 3) {
      setErrorText('Isi nama lengkap dulu ya.');
      return;
    }
    setSaving(true);
    setErrorText(null);
    setSuccessText(null);
    try {
      await cvStore.saveProfile({
        fullName: fields.fullName.trim(),
        title: fields.title.trim() || undefined,
        phone: fields.phone.trim() || undefined,
        email: fields.email.trim() || undefined,
        summary: fields.summary.trim() || undefined,
        experience: fields.experience.trim() || undefined,
        education: fields.education.trim() || undefined,
        skills: fields.skills.trim() || undefined,
        updatedAt: new Date().toISOString(),
      });
      setSuccessText('Tersimpan. CV ini akan ikut terkirim saat kamu melamar kerja.');
    } catch {
      setErrorText('Belum berhasil menyimpan. Coba lagi ya.');
    } finally {
      setSaving(false);
    }
  };

  const skillList = fields.skills
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}>
        <Text style={styles.backText}>‹ Kembali</Text>
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.title}>CV / Resume</Text>
        <Text style={styles.subtitle}>
          Isi data diri dan lampirkan file CV. Ini dipakai saat kamu melamar kerja.
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Sedang dimuat…</Text>
        </View>
      ) : (
        <>
          <Text style={styles.sectionTitle}>File CV</Text>
          {cvFile ? (
            <View style={styles.card}>
              <View style={styles.fileRow}>
                <Badge label="PDF" variant="primary" />
                <View style={styles.fileMain}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {cvFile.fileName}
                  </Text>
                  <Text style={styles.caption}>
                    {formatFileSize(cvFile.fileSizeBytes)} • {formatDateID(cvFile.uploadedAt)}
                  </Text>
                </View>
                <Badge label="Terpasang" variant="outline" />
              </View>
              <View style={styles.row}>
                <SecondaryButton
                  title="Ganti File"
                  loading={picking}
                  onPress={() => void handlePickFile()}
                  style={styles.flexButton}
                />
                <SecondaryButton
                  title="Hapus"
                  loading={removing}
                  onPress={() => void handleRemoveFile()}
                  style={styles.flexButton}
                />
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.body}>Belum ada file CV. Unggah CV PDF kamu di sini.</Text>
              <PrimaryButton
                title="Unggah CV (PDF)"
                loading={picking}
                onPress={() => void handlePickFile()}
              />
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.progressTopRow}>
              <Text style={styles.progressLabel}>Kelengkapan CV</Text>
              <Text style={styles.progressPercent}>{completeness}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${completeness}%` }]} />
            </View>

            <Text style={styles.previewName}>
              {fields.fullName.trim() || 'Nama kamu'}
            </Text>
            <Text style={styles.previewTitle}>{fields.title.trim() || 'Judul pekerjaanmu'}</Text>
            {fields.summary.trim() ? (
              <Text style={styles.body} numberOfLines={3}>
                {fields.summary.trim()}
              </Text>
            ) : null}
            {fields.experience.trim() ? (
              <Text style={styles.caption} numberOfLines={2}>
                {fields.experience.trim()}
              </Text>
            ) : null}
            {skillList.length > 0 ? (
              <View style={styles.skillRow}>
                {skillList.map((skill) => (
                  <Badge key={skill} label={skill} variant="outline" />
                ))}
              </View>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Data Diri</Text>
          <Field
            label="NAMA LENGKAP *"
            value={fields.fullName}
            onChangeText={(value) => setField('fullName', value)}
            placeholder="Nama lengkap kamu"
          />
          <Field
            label="JUDUL PEKERJAAN"
            value={fields.title}
            onChangeText={(value) => setField('title', value)}
            placeholder="Contoh: Barista, Admin Online Shop"
          />
          <Field
            label="NOMOR WHATSAPP"
            value={fields.phone}
            onChangeText={(value) => setField('phone', value)}
            placeholder="08xx xxxx xxxx"
            keyboardType="phone-pad"
          />
          <Field
            label="EMAIL"
            value={fields.email}
            onChangeText={(value) => setField('email', value)}
            placeholder="nama@email.com"
            keyboardType="email-address"
          />
          <Field
            label="RINGKASAN SINGKAT"
            value={fields.summary}
            onChangeText={(value) => setField('summary', value)}
            placeholder="Ceritakan diri kamu dalam 2–3 kalimat."
            multiline
          />
          <Field
            label="PENGALAMAN KERJA"
            value={fields.experience}
            onChangeText={(value) => setField('experience', value)}
            placeholder="Contoh: Barista di Kopi Senja (2024–sekarang)"
            multiline
          />
          <Field
            label="PENDIDIKAN"
            value={fields.education}
            onChangeText={(value) => setField('education', value)}
            placeholder="Contoh: SMK Negeri 1 Jakarta"
          />
          <Field
            label="KEAHLIAN"
            value={fields.skills}
            onChangeText={(value) => setField('skills', value)}
            placeholder="Pisahkan dengan koma: kopi, kasir, Excel"
          />

          <PrimaryButton title="Simpan CV" loading={saving} onPress={() => void handleSave()} />

          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
          {successText ? <Text style={styles.successText}>{successText}</Text> : null}
        </>
      )}
    </Screen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        style={[styles.input, multiline ? styles.inputMultiline : null]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : undefined}
        keyboardType={keyboardType}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  backText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  header: {
    gap: 6,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  centerState: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: Spacing.six,
  },
  stateText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 12,
  },
  body: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fileMain: {
    flex: 1,
    gap: 2,
  },
  fileName: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexButton: {
    flex: 1,
  },
  progressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    fontWeight: '700',
  },
  progressPercent: {
    ...typography.bodySmall,
    fontWeight: '800',
    color: colors.primary,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 999,
  },
  previewName: {
    ...typography.title,
    color: colors.textPrimary,
  },
  previewTitle: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.primary,
  },
  skillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  fieldWrap: {
    gap: 6,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    fontWeight: '700',
  },
  input: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  inputMultiline: {
    minHeight: 76,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
  successText: {
    ...typography.bodySmall,
    color: colors.primary,
    textAlign: 'center',
  },
});
