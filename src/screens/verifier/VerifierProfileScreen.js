import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

export default function VerifierProfileScreen() {
  const { profile, signOut } = useAuth();

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(profile?.name || 'V').charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{profile?.name}</Text>
        <Text style={styles.email}>{profile?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>✓ Verified Reviewer</Text>
        </View>
      </View>

      <View style={styles.card}>
        <InfoRow label="Role" value="Verifier" />
        <InfoRow label="Account Created" value={profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'} />
      </View>

      <TouchableOpacity style={styles.signOutBtn} onPress={confirmSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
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
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl, paddingTop: spacing.xl },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  avatarText: { fontSize: 36, fontWeight: '700', color: '#fff' },
  name: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary },
  email: { fontSize: fontSizes.sm, color: colors.textMuted, marginTop: 2 },
  roleBadge: { marginTop: spacing.sm, backgroundColor: colors.successLight, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: borderRadius.round },
  roleText: { fontSize: fontSizes.sm, color: colors.success, fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md, marginBottom: spacing.lg },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { fontSize: fontSizes.md, color: colors.textSecondary },
  infoValue: { fontSize: fontSizes.md, color: colors.textPrimary, fontWeight: '500' },
  signOutBtn: { borderWidth: 1.5, borderColor: colors.error, borderRadius: borderRadius.sm, paddingVertical: 14, alignItems: 'center' },
  signOutText: { fontSize: fontSizes.md, color: colors.error, fontWeight: '700' },
});
