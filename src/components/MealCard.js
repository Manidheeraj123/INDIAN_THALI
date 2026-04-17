import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';
import { colors, spacing, borderRadius, fontSizes, shadows } from '../constants/theme';

const MEAL_ICONS = { breakfast: 'sunny-outline', lunch: 'restaurant-outline', dinner: 'moon-outline' };

export default function MealCard({ meal, onPress }) {
  const { meal_type, status, photo_url, meal_date, total_calories } = meal;
  const icon = MEAL_ICONS[meal_type] || 'restaurant-outline';
  const label = meal_type.charAt(0).toUpperCase() + meal_type.slice(1);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.left}>
        {photo_url ? (
          <Image source={{ uri: photo_url }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.placeholder]}>
            <Ionicons name={icon} size={24} color={colors.textMuted} />
          </View>
        )}
      </View>
      <View style={styles.content}>
        <Text style={styles.mealType}>{label}</Text>
        {meal_date && <Text style={styles.date}>{new Date(meal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>}
        <StatusBadge status={status || 'not_uploaded'} />
        {status === 'reviewed' && total_calories != null && (
          <Text style={styles.calories}>{Math.round(total_calories)} kcal</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
    ...shadows.sm,
  },
  left: {},
  thumb: { width: 60, height: 60, borderRadius: borderRadius.sm },
  placeholder: {
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { flex: 1, gap: 4 },
  mealType: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary },
  date: { fontSize: fontSizes.sm, color: colors.textMuted },
  calories: { fontSize: fontSizes.sm, color: colors.primary, fontWeight: '600', marginTop: 2 },
});
