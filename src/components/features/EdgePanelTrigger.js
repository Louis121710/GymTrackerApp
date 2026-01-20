/**
 * Edge Panel Trigger Button - Android-style orange button
 * Can be dragged to reposition anywhere on screen
 * Supports swipe gesture to open panel
 */
import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, PanResponder, Dimensions, Vibration } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEdgePanel } from '../../context/EdgePanelContext';
import appStyle from '../../../appStyle';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const BUTTON_WIDTH = 8;  // Very thin width like Android edge panel
const BUTTON_HEIGHT = 120;  // Height of the button (long vertical button)
const BUTTON_RADIUS = 4;  // Border radius for curves
const TOUCH_AREA_WIDTH = 24;  // Larger touch area for easier interaction
const TOUCH_AREA_HEIGHT = BUTTON_HEIGHT + 40;  // Extended touch area

const EdgePanelTrigger = ({ onPress, onSwipeOpen, onEdgeChange }) => {
  const { position, isOnLeftEdge, isLoaded, savePosition } = useEdgePanel();
  const [isReadyToDrag, setIsReadyToDrag] = useState(false);
  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(SCREEN_HEIGHT / 2 - TOUCH_AREA_HEIGHT / 2)).current;
  const panResponderRef = useRef(null);
  const triggerAnim = useRef(new Animated.Value(0)).current;
  const isDragging = useRef(false);
  const isLongPressing = useRef(false);
  const longPressTimer = useRef(null);
  const startTime = useRef(0);

  // Sync animated values with context position when loaded or position changes
  useEffect(() => {
    if (isLoaded) {
      panX.setValue(position.x);
      panY.setValue(position.y);
      
      // Notify parent of edge change
      if (onEdgeChange) {
        onEdgeChange(isOnLeftEdge);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position.x, position.y, isLoaded, isOnLeftEdge]);

  useEffect(() => {
    panResponderRef.current = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        startTime.current = Date.now();
        isLongPressing.current = false;
        isDragging.current = false;
        setIsReadyToDrag(false);

        // Clear any existing timer
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        // Start long press timer (250ms)
        longPressTimer.current = setTimeout(() => {
          if (!isDragging.current) {
            isLongPressing.current = true;
            setIsReadyToDrag(true);
            // Vibrate to indicate ready to drag
            Vibration.vibrate(50); // Short vibration
            // Start drag mode
            panX.setOffset(panX._value);
            panY.setOffset(panY._value);
            panX.setValue(0);
            panY.setValue(0);
          }
        }, 250);
      },
      onPanResponderMove: (evt, gestureState) => {
        // If long press is active, allow dragging
        if (isLongPressing.current) {
          isDragging.current = true;
          
          // Calculate new position with bounds
          const newX = Math.max(
            -SCREEN_WIDTH + TOUCH_AREA_WIDTH,
            Math.min(0, panX._offset + gestureState.dx)
          );
          const newY = Math.max(
            0,
            Math.min(SCREEN_HEIGHT - TOUCH_AREA_HEIGHT, panY._offset + gestureState.dy)
          );

          panX.setValue(gestureState.dx);
          panY.setValue(gestureState.dy);
        } else {
          // Detect swipe to open - swipe away from the edge
          // Determine which edge the button is on based on current position
          const currentX = panX._value + panX._offset;
          const distanceToLeft = Math.abs(currentX - (-SCREEN_WIDTH + TOUCH_AREA_WIDTH));
          const distanceToRight = Math.abs(currentX - 0);
          const buttonIsOnLeftEdge = distanceToLeft < distanceToRight;
          
          // If on right edge, swipe left (negative dx) to open
          // If on left edge, swipe right (positive dx) to open
          const swipeThreshold = 20;
          const isHorizontalSwipe = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
          
          if (isHorizontalSwipe) {
            const isSwipeAway = buttonIsOnLeftEdge
              ? (gestureState.dx > swipeThreshold)  // Left edge: swipe right to open
              : (gestureState.dx < -swipeThreshold); // Right edge: swipe left to open
            
            if (isSwipeAway) {
              // Clear swipe detected - cancel long press timer and show visual feedback
              if (longPressTimer.current) {
                clearTimeout(longPressTimer.current);
                longPressTimer.current = null;
              }
              setIsReadyToDrag(false);
              const progress = Math.min(1, Math.abs(gestureState.dx) / 100);
              triggerAnim.setValue(progress);
            }
          }
          // Small movements won't cancel the timer - allows for natural finger movement
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        // Clear long press timer
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        const pressDuration = Date.now() - startTime.current;

        // If it was a long press and drag, handle movement
        if (isDragging.current && isLongPressing.current) {
          panX.flattenOffset();
          panY.flattenOffset();
          // Determine which edge is closer (left or right)
          const currentX = panX._value;
          const distanceToLeft = Math.abs(currentX - (-SCREEN_WIDTH + TOUCH_AREA_WIDTH));
          const distanceToRight = Math.abs(currentX - 0);
          
          // Snap to nearest edge
          const snappedToLeft = distanceToLeft < distanceToRight;
          const finalX = snappedToLeft
            ? -SCREEN_WIDTH + TOUCH_AREA_WIDTH  // Snap to left edge
            : 0;  // Snap to right edge

          // Keep Y within bounds (account for touch area)
          const finalY = Math.max(
            0,
            Math.min(SCREEN_HEIGHT - TOUCH_AREA_HEIGHT, panY._value)
          );

          // Save position (context will update edge state)
          savePosition(finalX, finalY);
          
          // Notify parent of edge change
          if (onEdgeChange) {
            onEdgeChange(snappedToLeft);
          }

          // Animate to snapped position
          Animated.parallel([
            Animated.spring(panX, {
              toValue: finalX,
              useNativeDriver: true,
              tension: 50,
              friction: 7,
            }),
            Animated.spring(panY, {
              toValue: finalY,
              useNativeDriver: true,
              tension: 50,
              friction: 7,
            }),
          ]).start();

          isDragging.current = false;
          isLongPressing.current = false;
          setIsReadyToDrag(false);
        } else {
          // Check for swipe to open - swipe away from the edge
          // Determine which edge the button is on based on current position
          const currentX = panX._value + panX._offset;
          const distanceToLeft = Math.abs(currentX - (-SCREEN_WIDTH + TOUCH_AREA_WIDTH));
          const distanceToRight = Math.abs(currentX - 0);
          const buttonIsOnLeftEdge = distanceToLeft < distanceToRight;
          
          // If on right edge, swipe left (negative dx) to open from right
          // If on left edge, swipe right (positive dx) to open from left
          const swipeThreshold = 40;
          const velocityThreshold = 0.3;
          const isHorizontalSwipe = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
          
          if (isHorizontalSwipe) {
            const isSwipeAway = buttonIsOnLeftEdge
              ? (gestureState.dx > swipeThreshold || gestureState.vx > velocityThreshold)  // Left edge: swipe right
              : (gestureState.dx < -swipeThreshold || gestureState.vx < -velocityThreshold); // Right edge: swipe left
            
            if (isSwipeAway) {
              if (onSwipeOpen) {
                onSwipeOpen(buttonIsOnLeftEdge);
              }
            }
          }

          // Reset animation
          Animated.spring(triggerAnim, {
            toValue: 0,
            useNativeDriver: true,
            tension: 300,
            friction: 20,
          }).start();

          isLongPressing.current = false;
          setIsReadyToDrag(false);
        }
      },
    });
  }, [onPress, onSwipeOpen, panX, panY, triggerAnim]);

  return (
    <Animated.View
      style={[
        styles.triggerButton,
        {
          transform: [
            { translateX: panX },
            { translateY: panY },
            {
              scale: triggerAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0.95],
              }),
            },
          ],
          opacity: triggerAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.7],
          }),
        },
      ]}
      {...(panResponderRef.current?.panHandlers || {})}
    >
      {/* Larger touch area - invisible but captures touches */}
      <View style={styles.touchArea}>
        {/* Visual button - smaller, centered in touch area */}
        <View style={[
          styles.buttonContainer,
          isOnLeftEdge ? styles.buttonContainerLeft : styles.buttonContainerRight,
        ]}>
          <LinearGradient
            colors={isReadyToDrag ? ['#E5E5E5', '#CCCCCC'] : appStyle.gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.triggerGradient,
              isOnLeftEdge ? styles.triggerGradientLeft : styles.triggerGradientRight,
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  triggerButton: {
    position: 'absolute',
    right: 0,
    zIndex: 100,
  },
  touchArea: {
    width: TOUCH_AREA_WIDTH,
    height: TOUCH_AREA_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainerRight: {
    alignItems: 'flex-end', // Align button to right edge of touch area
  },
  buttonContainerLeft: {
    alignItems: 'flex-start', // Align button to left edge of touch area
  },
  triggerGradient: {
    width: BUTTON_WIDTH,
    height: BUTTON_HEIGHT,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...appStyle.shadows.medium,
  },
  triggerGradientRight: {
    // When on right edge: more curve on left (inner) side
    borderTopLeftRadius: BUTTON_RADIUS,
    borderBottomLeftRadius: BUTTON_RADIUS,
    borderTopRightRadius: BUTTON_RADIUS * 0.5,
    borderBottomRightRadius: BUTTON_RADIUS * 0.5,
    borderRightWidth: 0,
  },
  triggerGradientLeft: {
    // When on left edge: more curve on right (inner) side
    borderTopRightRadius: BUTTON_RADIUS,
    borderBottomRightRadius: BUTTON_RADIUS,
    borderTopLeftRadius: BUTTON_RADIUS * 0.5,
    borderBottomLeftRadius: BUTTON_RADIUS * 0.5,
    borderLeftWidth: 0,
  },
});

export default EdgePanelTrigger;
