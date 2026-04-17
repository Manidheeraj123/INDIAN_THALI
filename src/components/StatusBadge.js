import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fontSizes, borderRadius, spacing } from '../constants/theme';

const configs = {
  not_uploaded: { label: 'Not Uploaded', bg: colors.notUploadedLight, text: colors.notUploaded },
  pending: { label: 'Pending Review', bg: colors.pendingLight, text: colors.warning },
  reviewed: { label: 'Reviewed', bg: colors.successLight, text: colors.success },
};

export default function StatusBadge({ status }) {
  const config = configs[status] || configs.not_uploaded;
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <View style={[styles.dot, { backgroundColor: config.text }]} />
      <Text style={[styles.label, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.round,
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
  },
});
