/**
 * Exercise item component for displaying exercise with sets in workout creation
 * Handles backward compatibility with old exercise format
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import appStyle from '../../../appStyle';

const ExerciseItem = ({ item, index, onEdit, onDelete }) => {
  const exerciseType = item.type || 'strength';
  
  // Handle backward compatibility: convert old format to new format
  const sets = item.sets && Array.isArray(item.sets) 
    ? item.sets 
    : item.weight !== undefined && item.reps !== undefined
      ? [{ weight: item.weight, reps: item.reps }]
      : [];
  
  return (
    <TouchableOpacity 
      style={styles.exerciseCard}
      onPress={() => onEdit && onEdit(index)}
      activeOpacity={0.7}
      delayPressIn={50}
    >
      <View style={styles.exerciseInfo}>
        <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseName}>{item.name}</Text>
          {exerciseType === 'cardio' && (
            <View style={styles.cardioBadge}>
              <MaterialCommunityIcons name="run" size={12} color="#4CAF50" />
              <Text style={styles.cardioBadgeText}>Cardio</Text>
            </View>
          )}
        </View>
        {sets.length > 0 && (
          <View style={styles.setsContainer}>
            {(Array.isArray(sets) ? sets : []).map((set, setIndex) => (
              <Text key={setIndex} style={styles.setDetail}>
                {exerciseType === 'cardio' 
                  ? `Set ${setIndex + 1}: ${set.duration || 'No duration'}${setIndex < sets.length - 1 ? ' • ' : ''}`
                  : `Set ${setIndex + 1}: ${set.weight || 0}kg × ${set.reps || 0} reps${setIndex < sets.length - 1 ? ' • ' : ''}`
                }
              </Text>
            ))}
          </View>
        )}
      </View>
      {onDelete && (
        <TouchableOpacity
          style={styles.deleteExerciseButton}
          onPress={(e) => {
            e.stopPropagation();
            onDelete(index);
          }}
        >
          <MaterialCommunityIcons name="delete" size={18} color="#F44336" />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  exerciseCard: {
    flexDirection: 'row',
    backgroundColor: appStyle.colors.cardBackground,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
    ...appStyle.shadows.small,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  exerciseName: {
    color: appStyle.colors.text,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  cardioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF5020',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  cardioBadgeText: {
    color: '#4CAF50',
    fontSize: 10,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  setsContainer: {
    marginTop: 5,
  },
  setDetail: {
    color: appStyle.colors.textSecondary,
    fontSize: 13,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginTop: 2,
  },
  deleteExerciseButton: {
    padding: 8,
    marginLeft: 10,
  },
});

export default ExerciseItem;
