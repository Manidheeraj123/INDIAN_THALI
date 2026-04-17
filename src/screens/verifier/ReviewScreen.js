import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, TextInput, Modal, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import NutritionBar from '../../components/NutritionBar';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

const WEIGHT_SUGGESTIONS = [25, 50, 75, 100, 150, 200];

export default function ReviewScreen({ route, navigation }) {
  const { mealId } = route.params;
  const { profile } = useAuth();
  const [meal, setMeal] = useState(null);
  const [foodItems, setFoodItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [weightInputs, setWeightInputs] = useState({});

  useEffect(() => {
    async function load() {
      const [{ data: mealData }, { data: foods }] = await Promise.all([
        supabase.from('meals').select(`*, users(name)`).eq('id', mealId).single(),
        supabase.from('food_items').select('*').order('name'),
      ]);
      setMeal(mealData);
      setFoodItems(foods || []);
      setLoading(false);
    }
    load();
  }, [mealId]);

  function calcNutrition(food, weightGrams) {
    const w = parseFloat(weightGrams) || 0;
    return {
      calories: (food.calories_per_100g * w) / 100,
      protein: (food.protein_per_100g * w) / 100,
      carbs: (food.carbs_per_100g * w) / 100,
      fat: (food.fat_per_100g * w) / 100,
    };
  }

  function addItem(food) {
    const defaultWeight = 100;
    setSelectedItems(prev => [...prev, { food, weight: defaultWeight, tempId: Date.now().toString() }]);
    setWeightInputs(prev => ({ ...prev, [food.id + Date.now()]: defaultWeight.toString() }));
    setShowPicker(false);
    setSearch('');
  }

  function removeItem(idx) {
    setSelectedItems(prev => prev.filter((_, i) => i !== idx));
  }

  function updateWeight(idx, val) {
    setSelectedItems(prev => prev.map((item, i) => i === idx ? { ...item, weight: parseFloat(val) || 0 } : item));
  }

  const totals = selectedItems.reduce((acc, { food, weight }) => {
    const n = calcNutrition(food, weight);
    return { calories: acc.calories + n.calories, protein: acc.protein + n.protein, carbs: acc.carbs + n.carbs, fat: acc.fat + n.fat };
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

  async function handleSubmit() {
    if (!selectedItems.length) { Alert.alert('No items', 'Add at least one food item.'); return; }
    const invalid = selectedItems.some(i => !i.weight || i.weight <= 0);
    if (invalid) { Alert.alert('Invalid weight', 'All items must have a valid weight.'); return; }

    setSubmitting(true);
    try {
      const mealItemsPayload = selectedItems.map(({ food, weight }) => {
        const n = calcNutrition(food, weight);
        return {
          meal_id: mealId,
          food_item_id: food.id,
          weight_grams: weight,
          calories: parseFloat(n.calories.toFixed(2)),
          protein: parseFloat(n.protein.toFixed(2)),
          carbs: parseFloat(n.carbs.toFixed(2)),
          fat: parseFloat(n.fat.toFixed(2)),
        };
      });

      const { error: itemsError } = await supabase.from('meal_items').insert(mealItemsPayload);
      if (itemsError) throw itemsError;

      const { error: updateError } = await supabase
        .from('meals')
        .update({ status: 'reviewed', reviewed_at: new Date().toISOString(), reviewed_by: profile.id })
        .eq('id', mealId);
      if (updateError) throw updateError;

      await sendPushNotification(meal.user_id, meal.meal_type);

      Alert.alert('Review submitted!', 'The meal has been reviewed and the user has been notified.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Submit failed', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function sendPushNotification(userId, mealType) {
    const { data: tokenData } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', userId)
      .maybeSingle();
    if (!tokenData?.token) return;

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: tokenData.token,
        title: 'Meal reviewed!',
        body: `Your ${mealType} has been reviewed. Check your nutrition details.`,
        data: { mealId },
      }),
    });
  }

  const filteredFoods = foodItems.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container}>
        {meal?.photo_url && <Image source={{ uri: meal.photo_url }} style={styles.photo} />}

        <View style={styles.mealInfo}>
          <Text style={styles.userName}>{meal?.users?.name}</Text>
          <Text style={styles.mealMeta}>
            {meal?.meal_type.charAt(0).toUpperCase() + meal?.meal_type.slice(1)} ·{' '}
            {new Date(meal?.meal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </Text>
          {meal?.note && <Text style={styles.note}>Note: {meal.note}</Text>}
        </View>

        <Text style={styles.sectionTitle}>Food Items</Text>

        {selectedItems.map(({ food, weight, tempId }, idx) => {
          const n = calcNutrition(food, weight);
          return (
            <View key={tempId || idx} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={styles.itemNameRow}>
                  <Text style={styles.itemName}>{food.name}</Text>
                  {food.is_veg ? <Text style={styles.vegDot}>🟢</Text> : <Text style={styles.vegDot}>🔴</Text>}
                </View>
                <TouchableOpacity onPress={() => removeItem(idx)}>
                  <Ionicons name="trash-outline" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>

              <Text style={styles.weightLabel}>Weight (grams)</Text>
              <View style={styles.weightRow}>
                {WEIGHT_SUGGESTIONS.map(w => (
                  <TouchableOpacity
                    key={w}
                    style={[styles.weightChip, weight === w && styles.weightChipActive]}
                    onPress={() => updateWeight(idx, w)}
                  >
                    <Text style={[styles.weightChipText, weight === w && styles.weightChipTextActive]}>{w}g</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.weightInput}
                value={weight.toString()}
                onChangeText={v => updateWeight(idx, v)}
                keyboardType="numeric"
                placeholder="Custom weight"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.nutritionPreview}>
                <NutrientChip label="Calories" value={n.calories.toFixed(0)} unit="kcal" color={colors.primary} />
                <NutrientChip label="Protein" value={n.protein.toFixed(1)} unit="g" color={colors.success} />
                <NutrientChip label="Carbs" value={n.carbs.toFixed(1)} unit="g" color={colors.secondary} />
                <NutrientChip label="Fat" value={n.fat.toFixed(1)} unit="g" color="#9C27B0" />
              </View>
            </View>
          );
        })}

        <TouchableOpacity style={styles.addBtn} onPress={() => setShowPicker(true)}>
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.addBtnText}>Add Food Item</Text>
        </TouchableOpacity>

        {selectedItems.length > 0 && (
          <View style={styles.totalsCard}>
            <Text style={styles.totalsTitle}>Meal Totals</Text>
            <Text style={styles.totalsCalories}>{Math.round(totals.calories)} kcal</Text>
            <NutritionBar label="Protein" value={totals.protein} color={colors.primary} total={100} showBar={false} />
            <NutritionBar label="Carbohydrates" value={totals.carbs} color={colors.secondary} total={100} showBar={false} />
            <NutritionBar label="Fat" value={totals.fat} color="#9C27B0" total={100} showBar={false} />
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.submitBtn, submitting && { opacity: 0.6 }]} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Approve & Submit</Text>}
        </TouchableOpacity>
      </View>

      <Modal visible={showPicker} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Food Item</Text>
            <TouchableOpacity onPress={() => { setShowPicker(false); setSearch(''); }}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search Indian foods…"
            placeholderTextColor={colors.textMuted}
            autoFocus
          />
          <FlatList
            data={filteredFoods}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.foodRow} onPress={() => addItem(item)}>
                <View style={styles.foodRowLeft}>
                  <Text style={styles.foodName}>{item.name}</Text>
                  <Text style={styles.foodMeta}>{item.calories_per_100g} kcal · P:{item.protein_per_100g}g · C:{item.carbs_per_100g}g · F:{item.fat_per_100g}g (per 100g)</Text>
                </View>
                <Text style={styles.vegIcon}>{item.is_veg ? '🟢' : '🔴'}</Text>
              </TouchableOpacity>
            )}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.noResults}>No items found for "{search}"</Text>}
          />
        </View>
      </Modal>
    </View>
  );
}

function NutrientChip({ label, value, unit, color }) {
  return (
    <View style={nStyles.chip}>
      <Text style={[nStyles.value, { color }]}>{value}{unit}</Text>
      <Text style={nStyles.label}>{label}</Text>
    </View>
  );
}

const nStyles = StyleSheet.create({
  chip: { flex: 1, alignItems: 'center', backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.sm, padding: 6 },
  value: { fontSize: fontSizes.sm, fontWeight: '700' },
  label: { fontSize: 10, color: colors.textMuted },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { paddingBottom: 100 },
  photo: { width: '100%', height: 260, resizeMode: 'cover' },
  mealInfo: { padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  userName: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary },
  mealMeta: { fontSize: fontSizes.sm, color: colors.textSecondary, marginTop: 2 },
  note: { fontSize: fontSizes.sm, color: colors.textMuted, marginTop: spacing.xs, fontStyle: 'italic' },
  sectionTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: colors.textPrimary, padding: spacing.lg, paddingBottom: spacing.sm },
  itemCard: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md, ...shadows.sm },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  itemNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flex: 1 },
  itemName: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  vegDot: { fontSize: 12 },
  weightLabel: { fontSize: fontSizes.xs, color: colors.textSecondary, fontWeight: '600', marginBottom: spacing.xs },
  weightRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  weightChip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: borderRadius.round, borderWidth: 1.5, borderColor: colors.border },
  weightChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  weightChipText: { fontSize: fontSizes.xs, color: colors.textSecondary },
  weightChipTextActive: { color: '#fff', fontWeight: '600' },
  weightInput: { borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm, paddingHorizontal: spacing.md, paddingVertical: 8, fontSize: fontSizes.md, color: colors.textPrimary, backgroundColor: colors.background, marginBottom: spacing.sm },
  nutritionPreview: { flexDirection: 'row', gap: spacing.xs },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, margin: spacing.lg, padding: spacing.md, borderWidth: 2, borderColor: colors.primary, borderRadius: borderRadius.md, borderStyle: 'dashed' },
  addBtnText: { fontSize: fontSizes.md, color: colors.primary, fontWeight: '600' },
  totalsCard: { margin: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.lg, ...shadows.sm },
  totalsTitle: { fontSize: fontSizes.sm, color: colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  totalsCalories: { fontSize: fontSizes.xxxl, fontWeight: '700', color: colors.primary, marginBottom: spacing.md },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  submitBtn: { backgroundColor: colors.success, borderRadius: borderRadius.sm, paddingVertical: 14, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: fontSizes.md, fontWeight: '700' },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary },
  searchInput: { margin: spacing.lg, borderWidth: 1.5, borderColor: colors.border, borderRadius: borderRadius.sm, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: fontSizes.md, color: colors.textPrimary, backgroundColor: colors.surface },
  foodRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  foodRowLeft: { flex: 1 },
  foodName: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary },
  foodMeta: { fontSize: fontSizes.xs, color: colors.textMuted, marginTop: 2 },
  vegIcon: { fontSize: 16, marginLeft: spacing.sm },
  noResults: { padding: spacing.lg, color: colors.textMuted, textAlign: 'center' },
});
