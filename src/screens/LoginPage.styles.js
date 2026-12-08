import { StyleSheet, Dimensions } from 'react-native';
import appStyle from '../../appStyle';

const { width } = Dimensions.get('window');

/**
 * Styles for LoginPage component
 * Extracted for better code organization and maintainability
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appStyle.colors.background,
  },
  background: {
    flex: 1,
    backgroundColor: appStyle.colors.background,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: Math.min(width * 0.75, 320),
    height: Math.min(width * 0.75 * 0.75, 240),
    marginBottom: 10,
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  formCard: {
    backgroundColor: appStyle.colors.surface,
    borderRadius: appStyle.roundness.large,
    padding: 32,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
    ...appStyle.shadows.large,
  },
  titleContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  titleAccent: {
    width: 60,
    height: 4,
    borderRadius: 2,
    marginBottom: 16,
  },
  authTitle: {
    ...appStyle.typography.h1,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  authSubtitle: {
    ...appStyle.typography.body,
    textAlign: 'center',
    color: appStyle.colors.textSecondary,
  },
  inputsContainer: {
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: appStyle.roundness.medium,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
    overflow: 'hidden',
    minHeight: 56,
  },
  inputIcon: {
    paddingLeft: 18,
    paddingRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    color: appStyle.colors.text,
    padding: 18,
    paddingLeft: 0,
    ...appStyle.typography.body,
  },
  authButton: {
    borderRadius: appStyle.roundness.full,
    overflow: 'hidden',
    marginBottom: 20,
    ...appStyle.shadows.accent,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: 56,
  },
  authButtonText: {
    color: appStyle.colors.text,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
    marginRight: 8,
  },
  buttonIcon: {
    marginLeft: 4,
  },
  switchButton: {
    alignItems: 'center',
    padding: 12,
  },
  switchText: {
    ...appStyle.typography.body,
    textAlign: 'center',
    color: appStyle.colors.textSecondary,
  },
  switchTextAccent: {
    color: appStyle.colors.accent,
    fontWeight: '600',
  },
  demoDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  demoDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: appStyle.colors.cardBorder,
  },
  demoDividerText: {
    ...appStyle.typography.caption,
    color: appStyle.colors.textSecondary,
    marginHorizontal: 12,
  },
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: appStyle.roundness.full,
    borderWidth: 1.5,
    borderColor: appStyle.colors.accent,
    gap: 8,
  },
  demoButtonText: {
    color: appStyle.colors.accent,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  demoHint: {
    ...appStyle.typography.caption,
    color: appStyle.colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  forgotPasswordButton: {
    alignItems: 'flex-end',
    marginTop: -8,
    marginBottom: 16,
    padding: 8,
  },
  forgotPasswordText: {
    ...appStyle.typography.caption,
    color: appStyle.colors.accent,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: appStyle.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: appStyle.colors.cardBorder,
    ...appStyle.shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: appStyle.colors.cardBorder,
  },
  modalTitle: {
    ...appStyle.typography.h2,
    color: appStyle.colors.text,
  },
  closeButton: {
    padding: 8,
  },
  modalBody: {
    padding: 24,
  },
  modalSubtitle: {
    ...appStyle.typography.body,
    color: appStyle.colors.textSecondary,
    marginBottom: 24,
    lineHeight: 22,
  },
  resetButton: {
    borderRadius: appStyle.roundness.full,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 24,
    ...appStyle.shadows.accent,
  },
});

export default styles;
