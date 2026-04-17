import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

export default function ReviewedScreen({ navigation }) {
  const { profile } = useAuth();
  const [reviewed, setReviewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReviewed = useCallback(async () => {
    const { data } = await supabase
      .from('meals')
      .select(`*, users(name), meal_items(calories)`)
      .eq('status', 'reviewed')
      .eq('reviewed_by', profile.id)
      .order('reviewed_at', { ascending: false });
    setReviewed(data || []);
    setLoading(false);
  }, [profile.id]);

  useFocusEffect(useCallback(() => { fetchReviewed(); }, [fetchReviewed]));

  async function onRefresh() {
    setRefreshing(true);
    await fetchReviewed();
    setRefreshing(false);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;

  if (!reviewed.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>📋</Text>
        <Text style={styles.emptyTitle}>No reviews yet</Text>
        <Text style={styles.emptyBody}>Meals you review will appear here.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={reviewed}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      renderItem={({ item }) => {
        const totalCal = (item.meal_items || []).reduce((s, i) => s + i.calories, 0);
        return (
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('MealDetailVerifier', { mealId: item.id })} activeOpacity={0.8}>
            {item.photo_url ? (
              <Image source={{ uri: item.photo_url }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="restaurant-outline" size={24} color={colors.textMuted} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.userName}>{item.users?.name}</Text>
              <Text style={styles.mealMeta}>{item.meal_type.charAt(0).toUpperCase() + item.meal_type.slice(1)} · {new Date(item.meal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.calories}>{Math.round(totalCal)} kcal</Text>
            </View>
            <View style={styles.reviewedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  emptyBody: { fontSize: fontSizes.md, color: colors.textSecondary, textAlign: 'center' },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.md, ...shadows.sm },
  thumb: { width: 64, height: 64, borderRadius: borderRadius.sm },
  thumbPlaceholder: { backgroundColor: colors.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1, gap: 3 },
  userName: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary },
  mealMeta: { fontSize: fontSizes.sm, color: colors.textSecondary },
  calories: { fontSize: fontSizes.sm, color: colors.primary, fontWeight: '600' },
  reviewedBadge: {},
});
