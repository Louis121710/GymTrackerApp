/**
 * Modal component for selecting/adding exercises
 * Handles exercise search, muscle group filtering, and custom exercise creation
 */
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, FlatList, ScrollView, TouchableWithoutFeedback } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import appStyle from '../../../appStyle';
import { EXERCISE_LIBRARY } from '../../constants/exercises';

const ExerciseModal = ({
  visible,
  editingExerciseIndex,
  newExercise,
  exerciseSearchQuery,
  selectedMuscleGroup,
  showSaveExercisePrompt,
  customExercises,
  exerciseType = 'strength', // 'strength' or 'cardio'
  onClose,
  onSearchChange,
  onMuscleGroupSelect,
  onExerciseSelect,
  onAddExercise,
  onSaveCustomExercise,
  onSkipSave,
  onReloadExercises // Callback to reload exercises after saving
}) => {
  const [activeTab, setActiveTab] = useState('browse'); // 'browse' or 'create'
  const [newExerciseName, setNewExerciseName] = useState('');
  const [selectedMuscleGroupForCreate, setSelectedMuscleGroupForCreate] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const COMMON_EXERCISES = Object.values(EXERCISE_LIBRARY).flat();
  // Get muscle groups - show all for strength, only Cardio for cardio
  const MUSCLE_GROUPS = exerciseType === 'cardio' 
    ? ['Cardio']
    : Object.keys(EXERCISE_LIBRARY).filter(group => group !== 'Cardio');
  
  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setActiveTab('browse');
      setNewExerciseName('');
      setSelectedMuscleGroupForCreate(null);
      setIsSaving(false);
    }
  }, [visible]);
  
  const getAllExercises = () => {
    const custom = Array.isArray(customExercises) ? customExercises : [];
    // Convert custom exercises to strings for compatibility
    const customNames = custom.map(ex => typeof ex === 'string' ? ex : ex.name);
    return [...COMMON_EXERCISES, ...customNames];
  };

  const getFilteredExercises = () => {
    let allExercises = selectedMuscleGroup 
      ? getExercisesByMuscleGroup(selectedMuscleGroup)
      : getAllExercises();
    
    // Filter by exercise type if cardio is selected
    if (exerciseType === 'cardio') {
      const cardioExercises = EXERCISE_LIBRARY['Cardio'] || [];
      allExercises = allExercises.filter(ex => {
        const exName = typeof ex === 'string' ? ex : ex;
        return cardioExercises.includes(exName);
      });
    } else {
      // For strength exercises, exclude cardio
      const cardioExercises = EXERCISE_LIBRARY['Cardio'] || [];
      allExercises = allExercises.filter(ex => {
        const exName = typeof ex === 'string' ? ex : ex;
        return !cardioExercises.includes(exName);
      });
    }
    
    if (!exerciseSearchQuery.trim()) {
      return allExercises;
    }
    
    const query = exerciseSearchQuery.toLowerCase().trim();
    return allExercises.filter(exercise => {
      const exName = typeof exercise === 'string' ? exercise : exercise;
      return exName.toLowerCase().includes(query);
    });
  };

  const getExercisesByMuscleGroup = (group) => {
    if (!group || !EXERCISE_LIBRARY[group]) return [];
    const commonExercises = EXERCISE_LIBRARY[group] || [];
    // Get custom exercises for this muscle group
    const custom = Array.isArray(customExercises) ? customExercises : [];
    const customForGroup = custom
      .filter(ex => {
        if (typeof ex === 'string') return false; // Old format without muscle group
        return ex.muscleGroup === group;
      })
      .map(ex => ex.name);
    return [...commonExercises, ...customForGroup];
  };

  const handleCreateAndSave = async () => {
    if (!newExerciseName.trim()) {
      return;
    }

    if (!selectedMuscleGroupForCreate) {
      // Show error - muscle group is required
      return;
    }

    const exerciseName = newExerciseName.trim();
    const safeCustomExercises = Array.isArray(customExercises) ? customExercises : [];
    const customNames = safeCustomExercises.map(ex => typeof ex === 'string' ? ex : ex.name);
    const allExercises = [...COMMON_EXERCISES, ...customNames];
    const exerciseExists = allExercises.some(ex => ex.toLowerCase() === exerciseName.toLowerCase());

    if (exerciseExists) {
      // Exercise already exists, just select it
      onExerciseSelect(exerciseName, exerciseType);
      setActiveTab('browse');
      setNewExerciseName('');
      setSelectedMuscleGroupForCreate(null);
      return;
    }

    setIsSaving(true);
    
    // Save to database with muscle group
    let saveSuccess = false;
    if (onSaveCustomExercise) {
      saveSuccess = await onSaveCustomExercise(exerciseName, selectedMuscleGroupForCreate);
      // Reload exercises list to include the new one
      if (saveSuccess && onReloadExercises) {
        await onReloadExercises();
      }
    }

    setIsSaving(false);

    if (saveSuccess) {
      // Select the exercise and switch to browse tab
      // The exercise will now appear in the list after reload
      onExerciseSelect(exerciseName, exerciseType);
      setActiveTab('browse');
      setNewExerciseName('');
      setSelectedMuscleGroupForCreate(null);
      // Clear search to show all exercises including the new one
      onSearchChange('');
      onMuscleGroupSelect(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View style={styles.headerLeft}>
                  <Text style={styles.modalTitle}>
                    {editingExerciseIndex !== null ? 'Edit Exercise' : exerciseType === 'cardio' ? 'Add Cardio Exercise' : 'Add Exercise'}
                  </Text>
                  {exerciseType === 'cardio' && (
                    <Text style={styles.modalSubtitle}>Cardio exercises use timers instead of weight/reps</Text>
                  )}
                </View>
                <View style={styles.headerRight}>
                  <TouchableOpacity
                    style={[styles.headerTabButton, activeTab === 'create' && styles.headerTabButtonActive]}
                    onPress={() => {
                      setActiveTab('create');
                      setNewExerciseName('');
                      onSearchChange('');
                      onMuscleGroupSelect(null);
                    }}
                  >
                    <MaterialCommunityIcons 
                      name="plus-circle" 
                      size={20} 
                      color={activeTab === 'create' ? '#FFFFFF' : appStyle.colors.primary} 
                    />
                    <Text style={[styles.headerTabButtonText, activeTab === 'create' && styles.headerTabButtonTextActive]}>
                      Create New
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                    <MaterialCommunityIcons name="close" size={24} color={appStyle.colors.text} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Tab Content */}
              {activeTab === 'create' ? (
                <View style={styles.createTabContent}>
                  <View style={styles.createTabHeader}>
                    <MaterialCommunityIcons name="dumbbell" size={32} color={appStyle.colors.primary} />
                    <Text style={styles.createTabTitle}>Create New Exercise</Text>
                    <Text style={styles.createTabSubtitle}>
                      Add a new {exerciseType === 'cardio' ? 'cardio' : 'strength'} exercise to the database
                    </Text>
                  </View>

                  <View style={styles.createInputSection}>
                    <Text style={styles.createInputLabel}>Exercise Name</Text>
                    <View style={styles.createInputContainer}>
                      <MaterialCommunityIcons name="dumbbell" size={20} color={appStyle.colors.primary} style={styles.createIcon} />
                      <TextInput
                        style={styles.createInput}
                        placeholder={`Enter ${exerciseType === 'cardio' ? 'cardio' : 'exercise'} name...`}
                        placeholderTextColor="#888"
                        value={newExerciseName}
                        onChangeText={setNewExerciseName}
                        color={appStyle.colors.text}
                        autoFocus={true}
                      />
                    </View>
                  </View>

                  <View style={styles.createInputSection}>
                    <Text style={styles.createInputLabel}>Body Part / Muscle Group *</Text>
                    <Text style={styles.createInputHelper}>
                      Select which part of the body this exercise targets
                    </Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false} 
                      style={styles.muscleGroupSelector}
                      contentContainerStyle={styles.muscleGroupSelectorContent}
                    >
                      {MUSCLE_GROUPS.map(group => (
                        <TouchableOpacity
                          key={group}
                          style={[
                            styles.muscleGroupOption,
                            selectedMuscleGroupForCreate === group && styles.muscleGroupOptionSelected
                          ]}
                          onPress={() => setSelectedMuscleGroupForCreate(group)}
                        >
                          <Text style={[
                            styles.muscleGroupOptionText,
                            selectedMuscleGroupForCreate === group && styles.muscleGroupOptionTextSelected
                          ]}>
                            {group}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    {!selectedMuscleGroupForCreate && (
                      <Text style={styles.muscleGroupError}>Please select a muscle group</Text>
                    )}
                  </View>

                  <View style={styles.createTabActions}>
                    <TouchableOpacity
                      style={styles.createCancelButton}
                      onPress={() => {
                        setActiveTab('browse');
                        setNewExerciseName('');
                        setSelectedMuscleGroupForCreate(null);
                      }}
                    >
                      <Text style={styles.createCancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.createSaveButton}
                      onPress={handleCreateAndSave}
                      disabled={!newExerciseName.trim() || !selectedMuscleGroupForCreate || isSaving}
                    >
                        <LinearGradient
                          colors={newExerciseName.trim() && selectedMuscleGroupForCreate && !isSaving ? appStyle.gradients.primary : ['#666', '#666']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.createSaveButtonGradient}
                        >
                        {isSaving ? (
                          <Text style={styles.createSaveButtonText}>Saving...</Text>
                        ) : (
                          <>
                            <MaterialCommunityIcons name="content-save" size={18} color="#FFFFFF" />
                            <Text style={styles.createSaveButtonText}>Save to Database</Text>
                          </>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>

                  {/* Exercise Name - Search and Select */}
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Search or Type Exercise Name</Text>
                    
                    {/* Search Input */}
                    <View style={styles.searchContainer}>
                      <MaterialCommunityIcons name="magnify" size={20} color="#888" style={styles.searchIcon} />
                      <TextInput
                        style={styles.searchInput}
                        placeholder="Search exercises..."
                        placeholderTextColor="#888"
                        value={exerciseSearchQuery}
                        onChangeText={onSearchChange}
                        color={appStyle.colors.text}
                      />
                      {exerciseSearchQuery.length > 0 && (
                        <TouchableOpacity
                          onPress={() => onSearchChange('')}
                          style={styles.searchClearButton}
                        >
                          <MaterialCommunityIcons name="close-circle" size={20} color="#888" />
                        </TouchableOpacity>
                      )}
                    </View>
                    
                    {/* Manual Input for Custom Exercise */}
                    {exerciseSearchQuery.length > 0 && !getAllExercises().some(ex => ex.toLowerCase() === exerciseSearchQuery.toLowerCase()) && (
                      <View style={styles.customExercisePrompt}>
                        <Text style={styles.customExercisePromptText}>
                          "{exerciseSearchQuery}" not found. Create it?
                        </Text>
                        <TouchableOpacity
                          style={styles.customExerciseCreateButton}
                          onPress={() => {
                            onExerciseSelect(exerciseSearchQuery, exerciseType);
                            onSearchChange('');
                          }}
                        >
                          <MaterialCommunityIcons name="plus-circle" size={18} color={appStyle.colors.primary} />
                          <Text style={styles.customExerciseCreateButtonText}>Create & Save</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {/* Muscle Group Tabs */}
                    {exerciseSearchQuery.length === 0 && (
                      <>
                        <Text style={styles.modalSubLabel}>Or select from exercises by muscle group:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.muscleGroupTabs}>
                          <TouchableOpacity
                            style={[styles.muscleGroupTab, selectedMuscleGroup === null && styles.muscleGroupTabActive]}
                            onPress={() => onMuscleGroupSelect(null)}
                          >
                            <Text style={[styles.muscleGroupTabText, selectedMuscleGroup === null && styles.muscleGroupTabTextActive]}>
                              All
                            </Text>
                          </TouchableOpacity>
                          {(Array.isArray(Object.keys(EXERCISE_LIBRARY)) ? Object.keys(EXERCISE_LIBRARY) : []).map(group => (
                            <TouchableOpacity
                              key={group}
                              style={[styles.muscleGroupTab, selectedMuscleGroup === group && styles.muscleGroupTabActive]}
                              onPress={() => onMuscleGroupSelect(group)}
                            >
                              <Text style={[styles.muscleGroupTabText, selectedMuscleGroup === group && styles.muscleGroupTabTextActive]}>
                                {group}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </>
                    )}
                  </View>

                  {/* Exercises List */}
                  <FlatList
                    data={getFilteredExercises()}
                keyExtractor={(item, index) => `${item}-${index}`}
                numColumns={2}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.exercisesListContent}
                style={styles.exercisesListFlatList}
                removeClippedSubviews={true}
                initialNumToRender={20}
                maxToRenderPerBatch={20}
                windowSize={10}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.exerciseOption,
                      newExercise.name === item && styles.exerciseOptionSelected
                    ]}
                    onPress={() => {
                      onExerciseSelect(item, exerciseType);
                      onSearchChange('');
                    }}
                  >
                    <Text style={[
                      styles.exerciseOptionText,
                      newExercise.name === item && styles.exerciseOptionTextSelected
                    ]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  exerciseSearchQuery.length > 0 ? (
                    <View style={styles.emptySearchResults}>
                      <MaterialCommunityIcons name="magnify" size={48} color="#666" />
                      <Text style={styles.emptySearchText}>No exercises found</Text>
                      <Text style={styles.emptySearchSubtext}>Try a different search or create a new exercise</Text>
                    </View>
                  ) : null
                }
                ListFooterComponent={
                  <>
                    {/* Save Exercise Prompt */}
                    {showSaveExercisePrompt && (
                      <View style={styles.saveExercisePrompt}>
                        <Text style={styles.saveExercisePromptText}>
                          Save "{newExercise.name.trim()}" to the global exercise database?
                        </Text>
                        <Text style={styles.saveExercisePromptSubtext}>
                          This exercise will be available for all users
                        </Text>
                        <View style={styles.saveExercisePromptButtons}>
                          <TouchableOpacity
                            style={styles.saveExercisePromptButton}
                            onPress={onSkipSave}
                          >
                            <Text style={styles.saveExercisePromptButtonText}>Skip</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.saveExercisePromptButton, styles.saveExercisePromptButtonPrimary]}
                            onPress={onSaveCustomExercise}
                          >
                            <Text style={[styles.saveExercisePromptButtonText, styles.saveExercisePromptButtonTextPrimary]}>
                              Save Globally
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Modal Actions */}
                    <View style={styles.modalButtonContainer}>
                      <TouchableOpacity
                        style={styles.modalCancelButton}
                        onPress={onClose}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.modalCancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.modalSaveButton}
                        onPress={() => onAddExercise(false, exerciseType)}
                        activeOpacity={0.7}
                      >
                        <LinearGradient
                          colors={appStyle.gradients.primary}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.modalSaveButtonGradient}
                        >
                          <Text style={styles.modalSaveButtonText}>
                            {editingExerciseIndex !== null ? 'Update' : 'Add'}
                          </Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </>
                }
                  />
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: appStyle.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    padding: 20,
    flexGrow: 1,
    ...appStyle.shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appStyle.colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: appStyle.roundness.small,
    borderWidth: 1,
    borderColor: appStyle.colors.primary,
    gap: 6,
  },
  headerTabButtonActive: {
    backgroundColor: appStyle.colors.primary,
    borderColor: appStyle.colors.primary,
  },
  headerTabButtonText: {
    color: appStyle.colors.primary,
    fontSize: 13,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  headerTabButtonTextActive: {
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    color: appStyle.colors.text,
    fontSize: 20,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  modalSubtitle: {
    color: appStyle.colors.textSecondary,
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginTop: 4,
  },
  createTabContent: {
    flex: 1,
    paddingVertical: 20,
  },
  createTabHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  createTabTitle: {
    color: appStyle.colors.text,
    fontSize: 22,
    fontFamily: appStyle.fonts.bold.fontFamily,
    marginTop: 12,
    marginBottom: 8,
  },
  createTabSubtitle: {
    color: appStyle.colors.textSecondary,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
    textAlign: 'center',
  },
  createInputSection: {
    marginBottom: 30,
  },
  createInputLabel: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.bold.fontFamily,
    marginBottom: 12,
  },
  createInputHelper: {
    color: appStyle.colors.textSecondary,
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginBottom: 12,
  },
  muscleGroupSelector: {
    marginTop: 8,
  },
  muscleGroupSelectorContent: {
    paddingRight: 10,
  },
  muscleGroupOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: appStyle.roundness.medium,
    backgroundColor: appStyle.colors.surfaceElevated,
    marginRight: 10,
    borderWidth: 2,
    borderColor: appStyle.colors.cardBorder,
    minWidth: 100,
    alignItems: 'center',
  },
  muscleGroupOptionSelected: {
    backgroundColor: appStyle.colors.primary,
    borderColor: appStyle.colors.primary,
  },
  muscleGroupOptionText: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  muscleGroupOptionTextSelected: {
    color: '#FFFFFF',
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  muscleGroupError: {
    color: '#FF6B6B',
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginTop: 8,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalLabel: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.bold.fontFamily,
    marginBottom: 10,
  },
  createInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appStyle.colors.surfaceElevated,
    borderRadius: appStyle.roundness.medium,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: appStyle.colors.primary,
  },
  createIcon: {
    marginRight: 12,
  },
  createInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  createTabActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  createCancelButton: {
    flex: 1,
    backgroundColor: appStyle.colors.surfaceElevated,
    paddingVertical: 16,
    borderRadius: appStyle.roundness.medium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  createCancelButtonText: {
    color: appStyle.colors.textSecondary,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  createSaveButton: {
    flex: 2,
    borderRadius: appStyle.roundness.medium,
    overflow: 'hidden',
    ...appStyle.shadows.medium,
  },
  createSaveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  createSaveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  modalSubLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginTop: 10,
    marginBottom: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appStyle.colors.surfaceElevated,
    borderRadius: appStyle.roundness.small,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  searchClearButton: {
    padding: 4,
  },
  customExercisePrompt: {
    backgroundColor: appStyle.colors.surfaceElevated,
    padding: 15,
    borderRadius: appStyle.roundness.small,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  customExercisePromptText: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginBottom: 10,
  },
  customExerciseCreateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appStyle.colors.surface,
    padding: 10,
    borderRadius: appStyle.roundness.small,
    gap: 6,
    borderWidth: 1,
    borderColor: appStyle.colors.primary,
  },
  customExerciseCreateButtonText: {
    color: appStyle.colors.primary,
    fontSize: 14,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  muscleGroupTabs: {
    marginVertical: 15,
    maxHeight: 50,
  },
  muscleGroupTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: appStyle.colors.surfaceElevated,
    marginRight: 8,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  muscleGroupTabActive: {
    backgroundColor: appStyle.colors.primary,
    borderColor: appStyle.colors.primary,
  },
  muscleGroupTabText: {
    color: '#888',
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  muscleGroupTabTextActive: {
    color: '#FFFFFF',
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  exercisesListFlatList: {
    maxHeight: 400,
  },
  exercisesListContent: {
    paddingBottom: 20,
  },
  exerciseOption: {
    flex: 1,
    padding: 12,
    borderRadius: appStyle.roundness.small,
    backgroundColor: appStyle.colors.surfaceElevated,
    margin: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  exerciseOptionSelected: {
    backgroundColor: appStyle.colors.surface,
    borderWidth: 2,
    borderColor: appStyle.colors.primary,
  },
  exerciseOptionText: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  exerciseOptionTextSelected: {
    color: appStyle.colors.primary,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  emptySearchResults: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptySearchText: {
    color: appStyle.colors.text,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
    marginTop: 15,
    marginBottom: 5,
  },
  emptySearchSubtext: {
    color: '#888',
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
    textAlign: 'center',
  },
  saveExercisePrompt: {
    backgroundColor: appStyle.colors.surfaceElevated,
    padding: 15,
    borderRadius: appStyle.roundness.small,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  saveExercisePromptText: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginBottom: 10,
  },
  saveExercisePromptSubtext: {
    color: '#888',
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginBottom: 10,
  },
  saveExercisePromptButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  saveExercisePromptButton: {
    flex: 1,
    padding: 10,
    borderRadius: appStyle.roundness.small,
    backgroundColor: appStyle.colors.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
  },
  saveExercisePromptButtonPrimary: {
    backgroundColor: appStyle.colors.primary,
    borderColor: appStyle.colors.primary,
  },
  saveExercisePromptButtonText: {
    color: appStyle.colors.text,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  saveExercisePromptButtonTextPrimary: {
    color: '#FFFFFF',
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 20,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: appStyle.colors.textSecondary,
    paddingVertical: 15,
    borderRadius: appStyle.roundness.medium,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelButtonText: {
    color: appStyle.colors.textSecondary,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  modalSaveButton: {
    flex: 2,
    borderRadius: appStyle.roundness.medium,
    marginLeft: 10,
    overflow: 'hidden',
    ...appStyle.shadows.medium,
  },
  modalSaveButtonGradient: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveButtonText: {
    color: appStyle.colors.text,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
});

export default ExerciseModal;
