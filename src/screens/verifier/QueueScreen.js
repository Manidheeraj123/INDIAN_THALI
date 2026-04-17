import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Image,
  StyleSheet, RefreshControl, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { colors, spacing, fontSizes, borderRadius, shadows } from '../../constants/theme';

export default function QueueScreen({ navigation }) {
  const [queue, setQueue] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchQueue = useCallback(async () => {
    const { data } = await supabase
      .from('meals')
      .select(`*, users(name, email)`)
      .eq('status', 'pending')
      .order('uploaded_at', { ascending: true });
    setQueue(data || []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { fetchQueue(); }, [fetchQueue]));

  async function onRefresh() {
    setRefreshing(true);
    await fetchQueue();
    setRefreshing(false);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;

  if (!queue.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>✅</Text>
        <Text style={styles.emptyTitle}>All caught up!</Text>
        <Text style={styles.emptyBody}>No pending meals to review.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={queue}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      ListHeaderComponent={<Text style={styles.count}>{queue.length} meal{queue.length !== 1 ? 's' : ''} pending review</Text>}
      renderItem={({ item }) => <QueueItem meal={item} onPress={() => navigation.navigate('Review', { mealId: item.id })} />}
    />
  );
}

function QueueItem({ meal, onPress }) {
  const elapsed = Math.floor((Date.now() - new Date(meal.uploaded_at)) / 3600000);
  const isUrgent = elapsed >= 20;

  return (
    <TouchableOpacity style={[styles.card, isUrgent && styles.cardUrgent]} onPress={onPress} activeOpacity={0.8}>
      {meal.photo_url ? (
        <Image source={{ uri: meal.photo_url }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Ionicons name="restaurant-outline" size={24} color={colors.textMuted} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.userName}>{meal.users?.name || 'Unknown user'}</Text>
        <Text style={styles.mealType}>{meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)} · {new Date(meal.meal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
        <View style={[styles.timeBadge, isUrgent && styles.timeBadgeUrgent]}>
          <Ionicons name="time-outline" size={12} color={isUrgent ? colors.error : colors.textMuted} />
          <Text style={[styles.timeText, isUrgent && styles.timeTextUrgent]}>
            {elapsed < 1 ? 'Just now' : `${elapsed}h ago`}{isUrgent ? ' — Urgent' : ''}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { fontSize: fontSizes.xl, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  emptyBody: { fontSize: fontSizes.md, color: colors.textSecondary, textAlign: 'center' },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  count: { fontSize: fontSizes.sm, color: colors.textMuted, marginBottom: spacing.md, fontWeight: '600' },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.sm,
    gap: spacing.md, ...shadows.sm,
  },
  cardUrgent: { borderLeftWidth: 4, borderLeftColor: colors.error },
  thumb: { width: 64, height: 64, borderRadius: borderRadius.sm },
  thumbPlaceholder: { backgroundColor: colors.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1, gap: 3 },
  userName: { fontSize: fontSizes.md, fontWeight: '600', color: colors.textPrimary },
  mealType: { fontSize: fontSizes.sm, color: colors.textSecondary },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  timeBadgeUrgent: {},
  timeText: { fontSize: fontSizes.xs, color: colors.textMuted },
  timeTextUrgent: { color: colors.error, fontWeight: '600' },
});
