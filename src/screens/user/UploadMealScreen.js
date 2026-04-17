import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Image,
  StyleSheet, ScrollView, Alert, ActivityIndicator, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const ICONS = { breakfast: 'sunny-outline', lunch: 'restaurant-outline', dinner: 'moon-outline' };

export default function UploadMealScreen({ route, navigation }) {
  const { profile } = useAuth();
  const [mealType, setMealType] = useState(route.params?.mealType || 'breakfast');
  const [note, setNote] = useState('');
  const [image, setImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function pickImage(fromCamera) {
    const fn = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await fn({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled) {
      if (Platform.OS === 'web') {
        setImage(result.assets[0].uri);
      } else {
        const compressed = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 1200 } }],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
        );
        setImage(compressed.uri);
      }
    }
  }

  async function handleUpload() {
    setErrorMsg('');
    if (!image) { setErrorMsg('Please take or select a photo of your meal.'); return; }

    const today = new Date().toISOString().split('T')[0];
    const { data: existing } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', profile.id)
      .eq('meal_type', mealType)
      .eq('meal_date', today)
      .maybeSingle();

    if (existing) {
      setErrorMsg(`You have already uploaded a ${mealType} photo for today.`);
      return;
    }

    setUploading(true);
    try {
      const ext = 'jpg';
      const fileName = `${profile.id}/${today}_${mealType}.${ext}`;
      // Convert image URI to a pure ArrayBuffer. (Some web bundlers break Blob objects inside cross-fetch)
      const response = await fetch(image);
      const arrayBuffer = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('meal-photos')
        .upload(fileName, arrayBuffer, { upsert: true, contentType: 'image/jpeg' });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('meal-photos').getPublicUrl(fileName);

      const { error: insertError } = await supabase.from('meals').insert({
        user_id: profile.id,
        meal_type: mealType,
        meal_date: today,
        photo_url: urlData.publicUrl,
        note: note.trim() || null,
        status: 'pending',
        uploaded_at: new Date().toISOString(),
      });
      if (insertError) throw insertError;

      setSuccessMsg('Your meal photo has been submitted for review!');
      setImage(null);
      setNote('');
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Upload Meal Photo</Text>
      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
      {successMsg ? <Text style={styles.successText}>{successMsg}</Text> : null}

      <Text style={styles.label}>Meal Type</Text>
      <View style={styles.chipRow}>
        {MEAL_TYPES.map(t => (
          <TouchableOpacity key={t} style={[styles.chip, mealType === t && styles.chipActive]} onPress={() => setMealType(t)}>
            <Ionicons name={ICONS[t]} size={16} color={mealType === t ? '#fff' : colors.textSecondary} />
            <Text style={[styles.chipText, mealType === t && styles.chipTextActive]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.photoSection}>
        {image ? (
          <TouchableOpacity onPress={() => setImage(null)}>
            <Image source={{ uri: image }} style={styles.preview} />
            <View style={styles.removeOverlay}>
              <Ionicons name="close-circle" size={28} color="#fff" />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.photoButtons}>
            <TouchableOpacity style={styles.photoBtn} onPress={() => pickImage(true)}>
              <Ionicons name="camera-outline" size={28} color={colors.primary} />
              <Text style={styles.photoBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.photoBtn} onPress={() => pickImage(false)}>
              <Ionicons name="images-outline" size={28} color={colors.primary} />
              <Text style={styles.photoBtnText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        style={styles.noteInput}
        value={note}
        onChangeText={setNote}
        placeholder="e.g. Home-cooked, added extra ghee…"
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={3}
        maxLength={300}
      />
      <Text style={styles.charCount}>{note.length}/300</Text>

      <TouchableOpacity style={[styles.uploadBtn, uploading && styles.btnDisabled]} onPress={handleUpload} disabled={uploading}>
        {uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.uploadBtnText}>Submit for Review</Text>}
      </TouchableOpacity>
      <Text style={styles.hint}>A verifier will review your meal and calculate nutrition within 24 hours.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.lg },
  errorText: { color: colors.error, fontSize: fontSizes.sm, marginBottom: spacing.md, textAlign: 'center', backgroundColor: colors.error + '20', padding: 8, borderRadius: 4 },
  successText: { color: colors.success, fontSize: fontSizes.md, fontWeight: '700', marginBottom: spacing.md, textAlign: 'center', backgroundColor: colors.successLight, padding: 12, borderRadius: 4 },
  label: { fontSize: fontSizes.sm, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, borderRadius: borderRadius.sm, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: fontSizes.sm, color: colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  photoSection: {
    height: 220, backgroundColor: colors.surface, borderRadius: borderRadius.md, marginBottom: spacing.lg,
    overflow: 'hidden', ...shadows.sm, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed',
  },
  preview: { width: '100%', height: '100%', resizeMode: 'cover' },
  removeOverlay: { position: 'absolute', top: 8, right: 8 },
  photoButtons: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  photoBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.md },
  photoBtnText: { fontSize: fontSizes.sm, color: colors.primary, fontWeight: '600' },
  divider: { width: 1, height: '60%', backgroundColor: colors.border },
  noteInput: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: fontSizes.md,
    color: colors.textPrimary, backgroundColor: colors.surface, textAlignVertical: 'top', minHeight: 80,
  },
  charCount: { fontSize: fontSizes.xs, color: colors.textMuted, textAlign: 'right', marginTop: 4, marginBottom: spacing.lg },
  uploadBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.sm, paddingVertical: 14, alignItems: 'center', marginBottom: spacing.sm },
  btnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#fff', fontSize: fontSizes.md, fontWeight: '700' },
  hint: { fontSize: fontSizes.xs, color: colors.textMuted, textAlign: 'center' },
});
