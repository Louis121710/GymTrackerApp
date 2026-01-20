/**
 * Android-style time picker modal for selecting duration
 * Mimics the Android clock app timer interface with scrollable wheels
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import appStyle from '../../../appStyle';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const ITEM_HEIGHT = 50;
const VISIBLE_ITEMS = 5;

const TimePickerModal = ({
  visible,
  initialDuration = 0, // in seconds
  onConfirm,
  onCancel
}) => {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);

  const hoursScrollRef = useRef(null);
  const minutesScrollRef = useRef(null);
  const secondsScrollRef = useRef(null);

  // Generate arrays for picker values
  const hoursArray = Array.from({ length: 24 }, (_, i) => i);
  const minutesArray = Array.from({ length: 60 }, (_, i) => i);
  const secondsArray = Array.from({ length: 60 }, (_, i) => i);

  useEffect(() => {
    if (visible) {
      // Parse initial duration
      const totalSeconds = parseInt(initialDuration) || 0;
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      
      setHours(h);
      setMinutes(m);
      setSeconds(s);

      // Scroll to initial values (account for padding)
      const paddingOffset = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);
      setTimeout(() => {
        if (hoursScrollRef.current) {
          hoursScrollRef.current.scrollTo({ y: paddingOffset + (h * ITEM_HEIGHT), animated: false });
        }
        if (minutesScrollRef.current) {
          minutesScrollRef.current.scrollTo({ y: paddingOffset + (m * ITEM_HEIGHT), animated: false });
        }
        if (secondsScrollRef.current) {
          secondsScrollRef.current.scrollTo({ y: paddingOffset + (s * ITEM_HEIGHT), animated: false });
        }
      }, 200);
    }
  }, [visible, initialDuration]);

  const handleConfirm = () => {
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    // Format as HH:MM:SS or MM:SS if hours is 0
    let formattedTime;
    if (hours > 0) {
      formattedTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    onConfirm(formattedTime, totalSeconds);
  };

  const handleScrollEnd = (offsetY, currentValue, setValue, scrollRef, maxValue) => {
    // Account for padding at the top
    const paddingOffset = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);
    const adjustedOffset = offsetY - paddingOffset;
    const index = Math.round(adjustedOffset / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, maxValue));
    
    setValue(clampedIndex);
    
    // Snap to position with a slight delay to allow momentum to finish
    const targetY = paddingOffset + (clampedIndex * ITEM_HEIGHT);
    // Only snap if we're not already at the target position
    if (Math.abs(offsetY - targetY) > 5) {
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTo({ y: targetY, animated: true });
        }
      }, 100);
    }
  };

  const renderPickerColumn = (values, selectedValue, onValueChange, scrollRef, label, maxValue) => {
    const paddingCount = Math.floor(VISIBLE_ITEMS / 2);
    const paddingItems = Array(paddingCount).fill(null);
    const allValues = [...paddingItems, ...values, ...paddingItems];
    
    // Calculate total content height
    const totalHeight = allValues.length * ITEM_HEIGHT;

    return (
      <View style={styles.pickerColumn}>
        <Text style={styles.pickerLabel}>{label}</Text>
        <View style={styles.pickerContainer}>
          <ScrollView
            ref={scrollRef}
            style={styles.pickerScrollView}
            contentContainerStyle={styles.pickerContent}
            showsVerticalScrollIndicator={false}
            snapToInterval={ITEM_HEIGHT}
            snapToAlignment="start"
            decelerationRate={0.92}
            bounces={false}
            nestedScrollEnabled={true}
            scrollEnabled={true}
            removeClippedSubviews={false}
            onScroll={(e) => {
              const offsetY = e.nativeEvent.contentOffset.y;
              const paddingOffset = ITEM_HEIGHT * paddingCount;
              const adjustedOffset = offsetY - paddingOffset;
              const index = Math.round(adjustedOffset / ITEM_HEIGHT);
              const clampedIndex = Math.max(0, Math.min(index, maxValue));
              
              // Update value in real-time (throttled)
              if (clampedIndex !== selectedValue) {
                onValueChange(clampedIndex);
              }
            }}
            onMomentumScrollEnd={(e) => {
              // Only snap after momentum ends
              handleScrollEnd(e.nativeEvent.contentOffset.y, selectedValue, onValueChange, scrollRef, maxValue);
            }}
            onScrollEndDrag={(e) => {
              // Only snap after drag ends
              handleScrollEnd(e.nativeEvent.contentOffset.y, selectedValue, onValueChange, scrollRef, maxValue);
            }}
            scrollEventThrottle={32}
          >
            {allValues.map((value, index) => {
              const actualIndex = index - paddingCount;
              const isSelected = actualIndex === selectedValue && value !== null;
              const displayValue = value !== null ? value.toString().padStart(2, '0') : '';

              return (
                <View
                  key={`${label}-${index}`}
                  style={[
                    styles.pickerItem,
                    { height: ITEM_HEIGHT },
                    isSelected && styles.pickerItemSelected
                  ]}
                  pointerEvents="none"
                >
                  <Text style={[
                    styles.pickerItemText,
                    isSelected && styles.pickerItemTextSelected
                  ]}>
                    {displayValue}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.pickerOverlay} pointerEvents="none">
            <View style={styles.pickerOverlayTop} />
            <View style={styles.pickerOverlaySelected} />
            <View style={styles.pickerOverlayBottom} />
          </View>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity 
          style={styles.modalOverlayTouchable}
          activeOpacity={1}
          onPress={onCancel}
        />
        <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Set Duration</Text>
                <TouchableOpacity onPress={onCancel}>
                  <MaterialCommunityIcons name="close" size={24} color={appStyle.colors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.pickerRow}>
                {renderPickerColumn(
                  hoursArray,
                  hours,
                  setHours,
                  hoursScrollRef,
                  'Hours',
                  23
                )}
                {renderPickerColumn(
                  minutesArray,
                  minutes,
                  setMinutes,
                  minutesScrollRef,
                  'Minutes',
                  59
                )}
                {renderPickerColumn(
                  secondsArray,
                  seconds,
                  setSeconds,
                  secondsScrollRef,
                  'Seconds',
                  59
                )}
              </View>

              <View style={styles.selectedTimeContainer}>
                <Text style={styles.selectedTimeLabel}>Selected:</Text>
                <Text style={styles.selectedTimeValue}>
                  {hours > 0 
                    ? `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
                    : `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
                  }
                </Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onCancel}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={handleConfirm}
                >
                  <Text style={styles.confirmButtonText}>Set</Text>
                </TouchableOpacity>
              </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: appStyle.colors.surface,
    borderRadius: 20,
    width: '90%',
    maxWidth: 400,
    padding: 20,
    ...appStyle.shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: appStyle.colors.text,
    fontSize: 20,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 20,
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  pickerLabel: {
    color: appStyle.colors.textSecondary,
    fontSize: 12,
    fontFamily: appStyle.fonts.regular.fontFamily,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  pickerContainer: {
    position: 'relative',
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    width: '100%',
    overflow: 'hidden',
  },
  pickerScrollView: {
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    width: '100%',
  },
  pickerContent: {
    paddingTop: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
    paddingBottom: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
    // Ensure content is tall enough for smooth scrolling - extra padding for momentum
    minHeight: ITEM_HEIGHT * (60 + VISIBLE_ITEMS * 2),
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: ITEM_HEIGHT,
  },
  pickerItemSelected: {
    backgroundColor: 'transparent',
  },
  pickerItemText: {
    color: appStyle.colors.textSecondary,
    fontSize: 24,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  pickerItemTextSelected: {
    color: appStyle.colors.text,
    fontSize: 28,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  pickerOverlayTop: {
    height: ITEM_HEIGHT * 2,
    backgroundColor: appStyle.colors.surface,
    opacity: 0.9,
  },
  pickerOverlaySelected: {
    height: ITEM_HEIGHT,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: appStyle.colors.primary,
    backgroundColor: appStyle.colors.primary + '10',
  },
  pickerOverlayBottom: {
    flex: 1,
    backgroundColor: appStyle.colors.surface,
    opacity: 0.9,
  },
  selectedTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
    paddingVertical: 15,
    backgroundColor: appStyle.colors.surfaceElevated,
    borderRadius: 12,
    gap: 10,
  },
  selectedTimeLabel: {
    color: appStyle.colors.textSecondary,
    fontSize: 14,
    fontFamily: appStyle.fonts.regular.fontFamily,
  },
  selectedTimeValue: {
    color: appStyle.colors.primary,
    fontSize: 20,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: appStyle.colors.accent,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: appStyle.colors.accent,
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: appStyle.colors.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: appStyle.fonts.bold.fontFamily,
  },
});

export default TimePickerModal;
