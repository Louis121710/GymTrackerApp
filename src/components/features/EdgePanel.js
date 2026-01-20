/**
 * Edge Panel Component - Android-style side panel for quick actions
 * Slides in from the right edge with blur backdrop
 * Supports drag gestures to open/close
 */
import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Dimensions,
  ScrollView,
  PanResponder,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import appStyle from '../../../appStyle';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PANEL_WIDTH = SCREEN_WIDTH * 0.75; // 75% of screen width

const EdgePanel = ({ visible, onClose, navigation, isOnLeftEdge = false }) => {
  // Initial value: positive for right edge (slides from right), negative for left edge (slides from left)
  const initialValue = isOnLeftEdge ? -PANEL_WIDTH : PANEL_WIDTH;
  const slideAnim = useRef(new Animated.Value(initialValue)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const panResponderRef = useRef(null);
  const dragX = useRef(0);

  useEffect(() => {
    const targetValue = isOnLeftEdge ? -PANEL_WIDTH : PANEL_WIDTH;
    
    if (visible) {
      // Reset to initial position before animating in
      slideAnim.setValue(targetValue);
      // Slide in animation - from left or right based on edge
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Slide out animation - to left or right based on edge
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetValue,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, isOnLeftEdge]);

  // Pan responder for drag gestures
  useEffect(() => {
    panResponderRef.current = PanResponder.create({
      onStartShouldSetPanResponder: (evt, gestureState) => {
        // Only respond to horizontal swipes from the left edge or on the panel
        return visible && (Math.abs(gestureState.dx) > Math.abs(gestureState.dy));
      },
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return visible && Math.abs(gestureState.dx) > 10;
      },
      onPanResponderGrant: () => {
        slideAnim.setOffset(slideAnim._value);
        slideAnim.setValue(0);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Allow dragging to close - direction depends on which edge panel is on
        let newValue;
        if (isOnLeftEdge) {
          // On left edge: drag right to close (positive dx moves panel right/away)
          newValue = Math.max(-PANEL_WIDTH, Math.min(0, gestureState.dx));
        } else {
          // On right edge: drag right to close (positive dx moves panel right/away)
          newValue = Math.max(0, Math.min(PANEL_WIDTH, gestureState.dx));
        }
        slideAnim.setValue(newValue);
        dragX.current = gestureState.dx;
        
        // Update backdrop opacity based on panel position
        const progress = 1 - (Math.abs(newValue) / PANEL_WIDTH);
        backdropOpacity.setValue(progress);
      },
      onPanResponderRelease: (evt, gestureState) => {
        slideAnim.flattenOffset();
        
        // Determine if should close based on edge position
        let shouldClose;
        if (isOnLeftEdge) {
          // On left edge: close if dragged right enough
          shouldClose = 
            gestureState.dx > PANEL_WIDTH * 0.3 || // Dragged more than 30%
            gestureState.vx > 0.5; // Fast swipe to the right
        } else {
          // On right edge: close if dragged right enough
          shouldClose = 
            gestureState.dx > PANEL_WIDTH * 0.3 || // Dragged more than 30%
            gestureState.vx > 0.5; // Fast swipe to the right
        }
        
        const targetValue = isOnLeftEdge ? -PANEL_WIDTH : PANEL_WIDTH;
        
        if (shouldClose) {
          // Close panel
          Animated.parallel([
            Animated.spring(slideAnim, {
              toValue: targetValue,
              useNativeDriver: true,
              tension: 65,
              friction: 11,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onClose();
          });
        } else {
          // Snap back to open
          Animated.parallel([
            Animated.spring(slideAnim, {
              toValue: 0,
              useNativeDriver: true,
              tension: 65,
              friction: 11,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();
        }
        dragX.current = 0;
      },
    });
  }, [visible, isOnLeftEdge, slideAnim, backdropOpacity, onClose]);

  if (!visible) return null;

  const quickActions = [
    {
      icon: 'plus',
      title: 'Add Record',
      subtitle: 'Log your weight',
      onPress: () => {
        onClose();
        navigation.navigate('AddRecord');
      },
      gradient: ['#FF3333', '#FF6B35'],
    },
    {
      icon: 'dumbbell',
      title: 'Start Workout',
      subtitle: 'Begin training',
      onPress: () => {
        onClose();
        navigation.navigate('CustomWorkout');
      },
      gradient: ['#FF6B35', '#FF8C42'],
    },
    {
      icon: 'chart-line',
      title: 'View Stats',
      subtitle: 'Track progress',
      onPress: () => {
        onClose();
        navigation.navigate('Stats');
      },
      gradient: ['#FF8C42', '#FFA366'],
    },
    {
      icon: 'account',
      title: 'Profile',
      subtitle: 'Manage account',
      onPress: () => {
        onClose();
        navigation.navigate('Profile');
      },
      gradient: ['#FF3333', '#FF6B35'],
    },
    {
      icon: 'format-list-bulleted',
      title: 'Workout History',
      subtitle: 'View all records',
      onPress: () => {
        onClose();
        navigation.navigate('AddRecord', { initialTab: 'view' });
      },
      gradient: ['#FF6B35', '#FF8C42'],
    },
    {
      icon: 'cog',
      title: 'Settings',
      subtitle: 'App preferences',
      onPress: () => {
        onClose();
        // Navigate to settings if available, or show alert
        navigation.navigate('Profile');
      },
      gradient: ['#FF8C42', '#FFA366'],
    },
  ];

  return (
    <>
      {/* Backdrop */}
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: backdropOpacity,
          },
        ]}
        pointerEvents={visible ? 'auto' : 'none'}
      />

      {/* Touchable backdrop to close */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            styles.backdropTouchable,
            {
              opacity: backdropOpacity,
            },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Panel */}
      <Animated.View
        style={[
          styles.panel,
          isOnLeftEdge ? styles.panelLeft : styles.panelRight,
          {
            transform: [{ translateX: slideAnim }],
          },
        ]}
        {...(panResponderRef.current?.panHandlers || {})}
      >
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Quick Actions</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={24} color={appStyle.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.panelContent}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.panelContentContainer}
        >
          {quickActions.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={styles.actionItem}
              onPress={action.onPress}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={action.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionIconContainer}
              >
                <MaterialCommunityIcons name={action.icon} size={24} color="#FFFFFF" />
              </LinearGradient>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={appStyle.colors.textSecondary}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 999,
  },
  backdropTouchable: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: PANEL_WIDTH,
    backgroundColor: appStyle.colors.surface,
    zIndex: 1001,
    ...appStyle.shadows.large,
    elevation: 20,
  },
  panelRight: {
    right: 0,
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
  },
  panelLeft: {
    left: 0,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: appStyle.colors.cardBorder,
  },
  panelTitle: {
    ...appStyle.typography.h2,
    color: appStyle.colors.text,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: appStyle.colors.surfaceElevated,
  },
  panelContent: {
    flex: 1,
  },
  panelContentContainer: {
    padding: 16,
    paddingBottom: 30,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appStyle.colors.cardBackground,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
    ...appStyle.shadows.small,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    ...appStyle.typography.bodyBold,
    color: appStyle.colors.text,
    marginBottom: 4,
  },
  actionSubtitle: {
    ...appStyle.typography.small,
    color: appStyle.colors.textSecondary,
  },
});

export default EdgePanel;
