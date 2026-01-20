import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import appStyle from '../../../appStyle';

const StyledAlert = ({ visible, title, message, buttons, type = 'info', onClose }) => {
  if (!visible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return { name: 'check-circle', color: appStyle.colors.success };
      case 'error':
        return { name: 'alert-circle', color: appStyle.colors.error };
      case 'warning':
        return { name: 'alert', color: appStyle.colors.warning };
      case 'info':
      default:
        return { name: 'information', color: appStyle.colors.info };
    }
  };

  const getGradient = () => {
    switch (type) {
      case 'success':
        return appStyle.gradients.success;
      case 'error':
        return ['#EF4444', '#DC2626'];
      case 'warning':
        return ['#FFA726', '#FF9800'];
      case 'info':
      default:
        return appStyle.gradients.primary;
    }
  };

  const icon = getIcon();
  const gradient = getGradient();

  // Default buttons if none provided
  const defaultButtons = buttons || [
    {
      text: 'OK',
      onPress: onClose,
      style: 'default',
    },
  ];

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.alertContainer}>
              <LinearGradient
                colors={[appStyle.colors.surface, appStyle.colors.surfaceElevated]}
                style={styles.alertContent}
              >
                {/* Icon */}
                <View style={styles.iconContainer}>
                  <MaterialCommunityIcons
                    name={icon.name}
                    size={24}
                    color={icon.color}
                  />
                </View>

                {/* Title */}
                {title && (
                  <Text style={styles.title}>{title}</Text>
                )}

                {/* Message */}
                {message && (
                  <Text style={styles.message}>{message}</Text>
                )}

                {/* Buttons */}
                <View style={styles.buttonContainer}>
                  {defaultButtons.map((button, index) => {
                    const isDestructive = button.style === 'destructive';
                    const isCancel = button.style === 'cancel';
                    const isLast = index === defaultButtons.length - 1;

                    return (
                      <TouchableOpacity
                        key={index}
                        onPress={() => {
                          if (button.onPress) {
                            button.onPress();
                          }
                          onClose();
                        }}
                        style={[
                          styles.button,
                          isLast && styles.buttonLast,
                          !isLast && styles.buttonNotLast,
                        ]}
                        activeOpacity={0.7}
                      >
                        {isDestructive ? (
                          <Text style={[styles.buttonText, styles.destructiveText]}>
                            {button.text}
                          </Text>
                        ) : isCancel ? (
                          <Text style={[styles.buttonText, styles.cancelText]}>
                            {button.text}
                          </Text>
                        ) : (
                          <LinearGradient
                            colors={gradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.buttonGradient}
                          >
                            <Text style={[styles.buttonText, styles.primaryButtonText]}>
                              {button.text}
                            </Text>
                          </LinearGradient>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </LinearGradient>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  alertContainer: {
    width: 270,
    borderRadius: 14,
    overflow: 'hidden',
    ...appStyle.shadows.large,
  },
  alertContent: {
    padding: 20,
    borderRadius: 14,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
    color: appStyle.colors.text,
  },
  message: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
    color: appStyle.colors.textSecondary,
    lineHeight: 18,
  },
  buttonContainer: {
    flexDirection: 'row',
    borderTopWidth: 0.5,
    borderTopColor: appStyle.colors.divider,
    marginTop: -20,
    marginHorizontal: -20,
    marginBottom: -20,
  },
  button: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonNotLast: {
    borderRightWidth: 0.5,
    borderRightColor: appStyle.colors.divider,
  },
  buttonLast: {
    borderRightWidth: 0,
  },
  buttonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: appStyle.colors.text,
  },
  cancelText: {
    color: appStyle.colors.textSecondary,
  },
  destructiveText: {
    color: appStyle.colors.error,
  },
});

export default StyledAlert;
