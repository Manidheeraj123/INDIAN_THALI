import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import StatusBadge from '../../components/StatusBadge';
import NutritionBar from '../../components/NutritionBar';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const ICONS = { breakfast: 'sunny-outline', lunch: 'restaurant-outline', dinner: 'moon-outline' };

export default function HomeScreen({ navigation }) {
  const { profile } = useAuth();
  const [meals, setMeals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  const fetchTodayMeals = useCallback(async () => {
    const { data } = await supabase
      .from('meals')
      .select(`*, meal_items(calories, protein, carbs, fat)`)
      .eq('user_id', profile.id)
      .eq('meal_date', today);
    setMeals(data || []);
  }, [profile.id, today]);

  useEffect(() => { fetchTodayMeals(); }, [fetchTodayMeals]);

  async function onRefresh() {
    setRefreshing(true);
    await fetchTodayMeals();
    setRefreshing(false);
  }

  function getMealForType(type) {
    return meals.find(m => m.meal_type === type);
  }

  function calcTotals(meal) {
    if (!meal?.meal_items?.length) return null;
    return meal.meal_items.reduce((acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }

  const dayTotals = meals
    .filter(m => m.status === 'reviewed')
    .flatMap(m => m.meal_items || [])
    .reduce((acc, item) => ({
      calories: acc.calories + (item.calories || 0),
      protein: acc.protein + (item.protein || 0),
      carbs: acc.carbs + (item.carbs || 0),
      fat: acc.fat + (item.fat || 0),
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.headerSection}>
        <Text style={styles.greeting}>{greeting()},</Text>
        <Text style={styles.name}>{profile?.name?.split(' ')[0] || 'there'} 👋</Text>
        <Text style={styles.date}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
      </View>

      {dayTotals.calories > 0 && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Today's Nutrition</Text>
          <View style={styles.calorieRow}>
            <Text style={styles.calorieValue}>{Math.round(dayTotals.calories)}</Text>
            <Text style={styles.calorieUnit}>kcal</Text>
          </View>
          <View style={styles.macroRow}>
            <MacroChip label="Protein" value={dayTotals.protein} color={colors.primary} />
            <MacroChip label="Carbs" value={dayTotals.carbs} color={colors.secondary} />
            <MacroChip label="Fat" value={dayTotals.fat} color="#9C27B0" />
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Today's Meals</Text>
      <Text style={styles.slaNote}>Review typically within 24 hours</Text>

      {MEAL_TYPES.map(type => {
        const meal = getMealForType(type);
        const totals = meal ? calcTotals(meal) : null;
        const status = meal?.status || 'not_uploaded';
        const label = type.charAt(0).toUpperCase() + type.slice(1);

        return (
          <TouchableOpacity
            key={type}
            style={styles.mealCard}
            onPress={() => {
              if (!meal) {
                navigation.navigate('UploadMeal', { mealType: type });
              } else if (meal.status === 'reviewed') {
                navigation.navigate('MealDetail', { mealId: meal.id });
              } else {
                Alert.alert('Meal uploaded', 'Your meal is currently being reviewed. You\'ll be notified when it\'s ready.');
              }
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.mealIcon, { backgroundColor: status === 'reviewed' ? colors.successLight : colors.surfaceAlt }]}>
              <Ionicons name={ICONS[type]} size={22} color={status === 'reviewed' ? colors.success : colors.textMuted} />
            </View>
            <View style={styles.mealContent}>
              <Text style={styles.mealLabel}>{label}</Text>
              {totals && <Text style={styles.mealCalories}>{Math.round(totals.calories)} kcal</Text>}
            </View>
            <View style={styles.mealRight}>
              <StatusBadge status={status} />
              {!meal && (
                <View style={styles.uploadHint}>
                  <Ionicons name="camera-outline" size={14} color={colors.primary} />
                  <Text style={styles.uploadHintText}>Upload</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function MacroChip({ label, value, color }) {
  return (
    <View style={[chipStyles.chip, { borderColor: color }]}>
      <Text style={[chipStyles.value, { color }]}>{value.toFixed(1)}g</Text>
      <Text style={chipStyles.label}>{label}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: { flex: 1, alignItems: 'center', borderWidth: 1.5, borderRadius: borderRadius.sm, padding: spacing.sm },
  value: { fontSize: fontSizes.md, fontWeight: '700' },
  label: { fontSize: fontSizes.xs, color: colors.textMuted, marginTop: 2 },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  headerSection: { marginBottom: spacing.lg },
  greeting: { fontSize: fontSizes.md, color: colors.textSecondary },
  name: { fontSize: fontSizes.xxl, fontWeight: '700', color: colors.textPrimary },
  date: { fontSize: fontSizes.sm, color: colors.textMuted, marginTop: 2 },
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  summaryTitle: { fontSize: fontSizes.sm, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  calorieRow: { flexDirection: 'row', alignItems: 'baseline', marginVertical: spacing.xs },
  calorieValue: { fontSize: 44, fontWeight: '700', color: '#fff' },
  calorieUnit: { fontSize: fontSizes.md, color: 'rgba(255,255,255,0.8)', marginLeft: 4 },
  macroRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  sectionTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  slaNote: { fontSize: fontSizes.xs, color: colors.textMuted, marginBottom: spacing.md },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
    ...shadows.sm,
  },
  mealIcon: { width: 44, height: 44, borderRadius: borderRadius.sm, justifyContent: 'center', alignItems: 'center' },
  mealContent: { flex: 1 },
  mealLabel: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary },
  mealCalories: { fontSize: fontSizes.sm, color: colors.primary, fontWeight: '600', marginTop: 2 },
  mealRight: { alignItems: 'flex-end', gap: 4 },
  uploadHint: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  uploadHintText: { fontSize: fontSizes.xs, color: colors.primary, fontWeight: '600' },
});
