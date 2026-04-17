import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { supabase } from '../../lib/supabase';
import NutritionBar from '../../components/NutritionBar';
import StatusBadge from '../../components/StatusBadge';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

export default function MealDetailScreen({ route }) {
  const { mealId } = route.params;
  const [meal, setMeal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('meals')
        .select(`*, meal_items(*, food_items(name))`)
        .eq('id', mealId)
        .single();
      setMeal(data);
      setLoading(false);
    }
    load();
  }, [mealId]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  if (!meal) return <View style={styles.center}><Text style={styles.error}>Meal not found.</Text></View>;

  const totals = (meal.meal_items || []).reduce(
    (acc, i) => ({ calories: acc.calories + i.calories, protein: acc.protein + i.protein, carbs: acc.carbs + i.carbs, fat: acc.fat + i.fat }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      {meal.photo_url && <Image source={{ uri: meal.photo_url }} style={styles.photo} />}

      <View style={styles.header}>
        <View>
          <Text style={styles.mealType}>{meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)}</Text>
          <Text style={styles.date}>{new Date(meal.meal_date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        </View>
        <StatusBadge status={meal.status} />
      </View>

      {meal.note && <View style={styles.noteBox}><Text style={styles.noteText}>📝 {meal.note}</Text></View>}

      {meal.status === 'reviewed' && (
        <>
          <View style={styles.totalCard}>
            <Text style={styles.totalTitle}>Meal Total</Text>
            <Text style={styles.totalCalories}>{Math.round(totals.calories)} kcal</Text>
            <NutritionBar label="Protein" value={totals.protein} color={colors.primary} total={totals.protein + totals.carbs + totals.fat} />
            <NutritionBar label="Carbohydrates" value={totals.carbs} color={colors.secondary} total={totals.protein + totals.carbs + totals.fat} />
            <NutritionBar label="Fat" value={totals.fat} color="#9C27B0" total={totals.protein + totals.carbs + totals.fat} />
          </View>

          <Text style={styles.itemsTitle}>Items in this meal</Text>
          {(meal.meal_items || []).map((item, idx) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemName}>{item.food_items?.name || 'Unknown item'}</Text>
                <Text style={styles.itemWeight}>{item.weight_grams}g</Text>
              </View>
              <View style={styles.itemMacros}>
                <MacroTag label="Cal" value={item.calories.toFixed(0)} unit="kcal" color={colors.primary} />
                <MacroTag label="Pro" value={item.protein.toFixed(1)} unit="g" color={colors.success} />
                <MacroTag label="Carb" value={item.carbs.toFixed(1)} unit="g" color={colors.secondary} />
                <MacroTag label="Fat" value={item.fat.toFixed(1)} unit="g" color="#9C27B0" />
              </View>
            </View>
          ))}
        </>
      )}

      {meal.status === 'pending' && (
        <View style={styles.pendingBox}>
          <Text style={styles.pendingIcon}>⏳</Text>
          <Text style={styles.pendingTitle}>Under Review</Text>
          <Text style={styles.pendingBody}>A verifier is reviewing your meal. Nutrition details will appear here once approved. Typically within 24 hours.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function MacroTag({ label, value, unit, color }) {
  return (
    <View style={tagStyles.tag}>
      <Text style={[tagStyles.value, { color }]}>{value}{unit}</Text>
      <Text style={tagStyles.label}>{label}</Text>
    </View>
  );
}

const tagStyles = StyleSheet.create({
  tag: { alignItems: 'center', flex: 1 },
  value: { fontSize: fontSizes.sm, fontWeight: '700' },
  label: { fontSize: fontSizes.xs, color: colors.textMuted },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { paddingBottom: spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: colors.error },
  photo: { width: '100%', height: 260, resizeMode: 'cover' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: spacing.lg },
  mealType: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary },
  date: { fontSize: fontSizes.sm, color: colors.textMuted, marginTop: 2 },
  noteBox: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.sm, padding: spacing.md },
  noteText: { fontSize: fontSizes.sm, color: colors.textSecondary },
  totalCard: {
    margin: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.lg, ...shadows.sm,
  },
  totalTitle: { fontSize: fontSizes.sm, color: colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  totalCalories: { fontSize: fontSizes.xxxl, fontWeight: '700', color: colors.primary, marginBottom: spacing.md },
  itemsTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: colors.textPrimary, marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  itemCard: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md, ...shadows.sm },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  itemName: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  itemWeight: { fontSize: fontSizes.sm, color: colors.textMuted, fontWeight: '600' },
  itemMacros: { flexDirection: 'row' },
  pendingBox: { margin: spacing.lg, backgroundColor: colors.pendingLight, borderRadius: borderRadius.md, padding: spacing.lg, alignItems: 'center' },
  pendingIcon: { fontSize: 40, marginBottom: spacing.sm },
  pendingTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: colors.warning, marginBottom: spacing.xs },
  pendingBody: { fontSize: fontSizes.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
