import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import MealCard from '../../components/MealCard';
import { colors, spacing, fontSizes } from '../../constants/theme';

export default function MealHistoryScreen({ navigation }) {
  const { profile } = useAuth();
  const [meals, setMeals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMeals = useCallback(async () => {
    const { data } = await supabase
      .from('meals')
      .select(`*, meal_items(calories, protein, carbs, fat)`)
      .eq('user_id', profile.id)
      .order('uploaded_at', { ascending: false });

    const enriched = (data || []).map(m => ({
      ...m,
      total_calories: (m.meal_items || []).reduce((s, i) => s + i.calories, 0),
    }));
    setMeals(enriched);
  }, [profile.id]);

  useFocusEffect(useCallback(() => { fetchMeals(); }, [fetchMeals]));

  async function onRefresh() {
    setRefreshing(true);
    await fetchMeals();
    setRefreshing(false);
  }

  if (!meals.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>🍽️</Text>
        <Text style={styles.emptyTitle}>No meals yet</Text>
        <Text style={styles.emptyBody}>Upload your first meal from the Home tab.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={meals}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      renderItem={({ item }) => (
        <MealCard
          meal={item}
          onPress={() => item.status === 'reviewed' && navigation.navigate('MealDetail', { mealId: item.id })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  emptyBody: { fontSize: fontSizes.md, color: colors.textSecondary, textAlign: 'center' },
});
