/**
 * Styled Alert Utility
 * Drop-in replacement for Alert.alert() with custom styling
 * 
 * Usage:
 * import { alert } from '../utils/alert';
 * 
 * // Simple alert
 * alert('Error', 'Something went wrong');
 * 
 * // Alert with buttons
 * alert('Confirm', 'Are you sure?', [
 *   { text: 'Cancel', style: 'cancel' },
 *   { text: 'OK', onPress: () => console.log('OK pressed') }
 * ]);
 */

import { alert as contextAlert } from '../context/AlertContext';

export const alert = contextAlert;

export default alert;
