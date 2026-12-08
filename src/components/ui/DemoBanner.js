/**
 * Thin banner shown on every screen while demo mode is active.
 * Makes it obvious the data is sample data, with a one-tap way out.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import appStyle from '../../../appStyle';

const DemoBanner = ({ onExit }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.banner, { paddingTop: insets.top + 6 }]}>
      <View style={styles.label}>
        <MaterialCommunityIcons name="flask-outline" size={16} color="#FFFFFF" />
        <Text style={styles.text} numberOfLines={1}>
          Demo mode - sample data only
        </Text>
      </View>
      <TouchableOpacity
        style={styles.exitButton}
        onPress={onExit}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Exit demo mode"
      >
        <Text style={styles.exitText}>Exit demo</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    paddingHorizontal: 16,
    backgroundColor: appStyle.colors.accentDark,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 6,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  exitButton: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  exitText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default DemoBanner;
