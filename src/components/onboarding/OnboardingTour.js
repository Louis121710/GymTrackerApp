import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Dimensions,
  Animated,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useOnboarding } from '../../context/OnboardingContext';
import appStyle from '../../../appStyle';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Tour steps configuration
export const TOUR_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Gym Tracker! 🎉',
    description: 'Let\'s take a quick tour of the app to help you get started.',
    icon: 'wave',
    showHighlight: false,
  },
  {
    id: 'edge-panel',
    title: 'Quick Actions Panel',
    description: 'Swipe from the edge to access quick actions like logging your weight, creating workouts, and more. You can also drag the orange button to move it!',
    icon: 'gesture-swipe',
    highlightType: 'circle',
    target: 'edge-panel-trigger',
  },
  {
    id: 'navigation',
    title: 'Navigation Tabs',
    description: 'Use the bottom tabs to navigate between Home, Records, Stats, Workouts, and Profile.',
    icon: 'navigation',
    highlightType: 'bar',
    target: 'bottom-tabs',
  },
  {
    id: 'home',
    title: 'Home Dashboard',
    description: 'Here you can see your quick stats, streaks, recent activity, and daily motivation quotes.',
    icon: 'home',
    highlightType: 'full',
  },
  {
    id: 'add-record',
    title: 'Log Your Weight',
    description: 'Tap "Add Record" to log your daily weight and track your progress over time.',
    icon: 'scale-bathroom',
    target: 'add-record-tab',
    highlightType: 'button',
  },
  {
    id: 'stats',
    title: 'View Your Progress',
    description: 'The Stats tab shows detailed charts and analytics of your fitness journey.',
    icon: 'chart-line',
    target: 'stats-tab',
    highlightType: 'tab',
  },
  {
    id: 'complete',
    title: 'You\'re All Set! 🎊',
    description: 'You now know the basics. Start logging your weight and workouts to track your fitness journey!',
    icon: 'check-circle',
    showHighlight: false,
  },
];

const OnboardingTour = ({ visible, onComplete }) => {
  const { currentStep, nextStep, previousStep, completeOnboarding } = useOnboarding();
  const [fadeAnim] = useState(new Animated.Value(0));
  const step = TOUR_STEPS[currentStep];

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, currentStep]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      nextStep();
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      previousStep();
    }
  };

  const handleComplete = async () => {
    await completeOnboarding();
    if (onComplete) onComplete();
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!visible || !step) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleSkip}
    >
      <StatusBar backgroundColor="rgba(0,0,0,0.8)" barStyle="light-content" />
      <View style={styles.container}>
        {/* Dark overlay */}
        <View style={styles.overlay} />
        
        {/* Content */}
        <Animated.View 
          style={[
            styles.content,
            { opacity: fadeAnim }
          ]}
        >
          {/* Icon */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#FF3333', '#FF6B35', '#FF8C42']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconGradient}
            >
              <MaterialCommunityIcons 
                name={step.icon} 
                size={48} 
                color="#FFFFFF" 
              />
            </LinearGradient>
          </View>

          {/* Title */}
          <Text style={styles.title}>{step.title}</Text>

          {/* Description */}
          <Text style={styles.description}>{step.description}</Text>

          {/* Progress dots */}
          <View style={styles.progressContainer}>
            {TOUR_STEPS.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.progressDot,
                  index === currentStep && styles.progressDotActive,
                ]}
              />
            ))}
          </View>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {/* Skip button (only show if not last step) */}
            {currentStep < TOUR_STEPS.length - 1 && (
              <TouchableOpacity
                style={styles.skipButton}
                onPress={handleSkip}
                activeOpacity={0.8}
              >
                <Text style={styles.skipButtonText}>Skip</Text>
              </TouchableOpacity>
            )}

            {/* Navigation buttons */}
            <View style={styles.navButtons}>
              {/* Previous button */}
              {currentStep > 0 && (
                <TouchableOpacity
                  style={styles.prevButton}
                  onPress={handlePrevious}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                  <Text style={styles.prevButtonText}>Previous</Text>
                </TouchableOpacity>
              )}

              {/* Next/Complete button */}
              <TouchableOpacity
                style={styles.nextButton}
                onPress={handleNext}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#FF3333', '#FF6B35', '#FF8C42']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.nextButtonGradient}
                >
                  <Text style={styles.nextButtonText}>
                    {currentStep < TOUR_STEPS.length - 1 ? 'Next' : 'Get Started'}
                  </Text>
                  {currentStep < TOUR_STEPS.length - 1 && (
                    <MaterialCommunityIcons name="arrow-right" size={20} color="#FFFFFF" />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
  },
  content: {
    width: SCREEN_WIDTH - 40,
    backgroundColor: appStyle.colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontFamily: appStyle.fonts.bold.fontFamily,
    color: appStyle.colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    fontFamily: appStyle.fonts.regular.fontFamily,
    color: appStyle.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  progressContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: appStyle.colors.cardBorder,
    marginHorizontal: 4,
  },
  progressDotActive: {
    backgroundColor: appStyle.colors.primary,
    width: 24,
  },
  buttonContainer: {
    width: '100%',
  },
  skipButton: {
    alignSelf: 'flex-end',
    padding: 8,
    marginBottom: 12,
  },
  skipButtonText: {
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
    color: appStyle.colors.textSecondary,
  },
  navButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prevButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: appStyle.colors.cardBorder,
    borderRadius: 12,
    marginRight: 12,
  },
  prevButtonText: {
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
    color: '#FFFFFF',
    marginLeft: 8,
  },
  nextButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  nextButtonText: {
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
    color: '#FFFFFF',
    marginRight: 8,
  },
});

export default OnboardingTour;
