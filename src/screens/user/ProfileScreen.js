import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

const DIET_OPTIONS = ['veg', 'non-veg', 'vegan'];
const GENDER_OPTIONS = ['male', 'female', 'other'];

export default function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name || '',
    age: profile?.age?.toString() || '',
    gender: profile?.gender || '',
    weight_kg: profile?.weight_kg?.toString() || '',
    height_cm: profile?.height_cm?.toString() || '',
    diet_preference: profile?.diet_preference || '',
  });
  const [saving, setSaving] = useState(false);

  function set(key, val) { setForm(f => ({ ...f, [key]: val })); }

  async function handleSave() {
    if (!form.name.trim()) { Alert.alert('Name required'); return; }
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        age: form.age ? parseInt(form.age) : null,
        gender: form.gender || null,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : null,
        diet_preference: form.diet_preference || null,
      });
      setEditing(false);
    } catch (err) {
      Alert.alert('Save failed', err.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(profile?.name || 'U').charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{profile?.name}</Text>
        <Text style={styles.email}>{profile?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{profile?.role === 'verifier' ? '✓ Verifier' : '🍽️ User'}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Profile Info</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)}>
              <Text style={styles.editBtn}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        {editing ? (
          <>
            <Field label="Name" value={form.name} onChangeText={v => set('name', v)} />
            <Field label="Age" value={form.age} onChangeText={v => set('age', v)} keyboardType="numeric" />

            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipRow}>
              {GENDER_OPTIONS.map(g => (
                <TouchableOpacity key={g} style={[styles.chip, form.gender === g && styles.chipActive]} onPress={() => set('gender', form.gender === g ? '' : g)}>
                  <Text style={[styles.chipText, form.gender === g && styles.chipTextActive]}>{g.charAt(0).toUpperCase() + g.slice(1)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <View style={styles.half}><Field label="Weight (kg)" value={form.weight_kg} onChangeText={v => set('weight_kg', v)} keyboardType="numeric" /></View>
              <View style={styles.half}><Field label="Height (cm)" value={form.height_cm} onChangeText={v => set('height_cm', v)} keyboardType="numeric" /></View>
            </View>

            <Text style={styles.label}>Diet Preference</Text>
            <View style={styles.chipRow}>
              {DIET_OPTIONS.map(d => (
                <TouchableOpacity key={d} style={[styles.chip, form.diet_preference === d && styles.chipActive]} onPress={() => set('diet_preference', form.diet_preference === d ? '' : d)}>
                  <Text style={[styles.chipText, form.diet_preference === d && styles.chipTextActive]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.editActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <InfoRow label="Age" value={profile?.age ? `${profile.age} years` : '—'} />
            <InfoRow label="Gender" value={profile?.gender || '—'} />
            <InfoRow label="Weight" value={profile?.weight_kg ? `${profile.weight_kg} kg` : '—'} />
            <InfoRow label="Height" value={profile?.height_cm ? `${profile.height_cm} cm` : '—'} />
            <InfoRow label="Diet" value={profile?.diet_preference || '—'} />
          </>
        )}
      </View>

      <TouchableOpacity style={styles.signOutBtn} onPress={confirmSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Field({ label, ...props }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.textMuted} {...props} />
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  avatarText: { fontSize: 36, fontWeight: '700', color: '#fff' },
  name: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary },
  email: { fontSize: fontSizes.sm, color: colors.textMuted, marginTop: 2 },
  roleBadge: { marginTop: spacing.sm, backgroundColor: colors.primaryLight + '20', paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: borderRadius.round },
  roleText: { fontSize: fontSizes.sm, color: colors.primary, fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md, marginBottom: spacing.lg },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  cardTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: colors.textPrimary },
  editBtn: { fontSize: fontSizes.md, color: colors.primary, fontWeight: '600' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { fontSize: fontSizes.md, color: colors.textSecondary },
  infoValue: { fontSize: fontSizes.md, color: colors.textPrimary, fontWeight: '500' },
  label: { fontSize: fontSizes.sm, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.xs },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: fontSizes.md, color: colors.textPrimary, backgroundColor: colors.background },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.round, borderWidth: 1.5, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: fontSizes.sm, color: colors.textSecondary },
  chipTextActive: { color: '#fff' },
  row: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
  editActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  cancelBtn: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: fontSizes.md, color: colors.textSecondary, fontWeight: '600' },
  saveBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.sm, paddingVertical: 12, alignItems: 'center' },
  saveBtnText: { fontSize: fontSizes.md, color: '#fff', fontWeight: '700' },
  signOutBtn: { borderWidth: 1.5, borderColor: colors.error, borderRadius: borderRadius.sm, paddingVertical: 14, alignItems: 'center' },
  signOutText: { fontSize: fontSizes.md, color: colors.error, fontWeight: '700' },
});
