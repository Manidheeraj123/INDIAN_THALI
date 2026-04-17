import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';



export default function SignupScreen({ navigation }) {
  const { signUp } = useAuth();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  function set(key, val) { setForm(f => ({ ...f, [key]: val })); }

  async function handleSignup() {
    setErrorMsg('');
    setSuccessMsg('');
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setErrorMsg('Name, email, and password are required.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUp({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        name: form.name.trim(),
        role: 'user',
        age: null,
        gender: null,
        weight_kg: null,
        height_cm: null,
        diet_preference: null,
      });
      setSuccessMsg('Account securely created! You can now sign in.');
      setForm({
        name: '', email: '', password: '', confirmPassword: '',
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Start tracking your nutrition today</Text>
        </View>

        <View style={styles.card}>
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          {successMsg ? <Text style={styles.successText}>{successMsg}</Text> : null}

          <InputField label="Full Name *" value={form.name} onChangeText={v => set('name', v)} placeholder="Priya Sharma" />
          <InputField label="Email *" value={form.email} onChangeText={v => set('email', v)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <InputField label="Password *" value={form.password} onChangeText={v => set('password', v)} placeholder="Min. 6 characters" secureTextEntry />
          <InputField label="Confirm Password *" value={form.confirmPassword} onChangeText={v => set('confirmPassword', v)} placeholder="Re-enter password" secureTextEntry />


          <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleSignup} disabled={loading}>
            <Text style={styles.btnText}>{loading ? 'Creating account…' : 'Create Account'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.link}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InputField({ label, ...props }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.textMuted} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, padding: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.xl },
  title: { fontSize: fontSizes.xxl, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: fontSizes.sm, color: colors.textSecondary, marginTop: spacing.xs },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  sectionTitle: { fontSize: fontSizes.md, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.md, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  label: { fontSize: fontSizes.sm, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.xs },
  errorText: { color: colors.error, fontSize: fontSizes.sm, marginBottom: spacing.md, textAlign: 'center', backgroundColor: colors.error + '20', padding: 8, borderRadius: 4 },
  successText: { color: colors.success, fontSize: fontSizes.md, fontWeight: '700', marginBottom: spacing.md, textAlign: 'center', backgroundColor: colors.successLight, padding: 12, borderRadius: 4 },
  input: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: fontSizes.md,
    color: colors.textPrimary, backgroundColor: colors.background,
  },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.round, borderWidth: 1.5, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: fontSizes.sm, color: colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  row: { flexDirection: 'row', gap: spacing.sm },
  halfField: { flex: 1 },
  btn: { backgroundColor: colors.primary, borderRadius: borderRadius.sm, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: fontSizes.md, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg, marginBottom: spacing.xl },
  footerText: { fontSize: fontSizes.md, color: colors.textSecondary },
  link: { fontSize: fontSizes.md, color: colors.primary, fontWeight: '600' },
});
