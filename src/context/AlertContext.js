import React, { createContext, useContext, useState } from 'react';
import StyledAlert from '../components/ui/StyledAlert';

const AlertContext = createContext();

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

// Global reference for alert function
let globalAlertFunction = null;

export const AlertProvider = ({ children }) => {
  const [alert, setAlert] = useState({
    visible: false,
    title: '',
    message: '',
    buttons: [],
    type: 'info',
  });

  const showAlert = (title, message, buttons, type = 'info') => {
    return new Promise((resolve) => {
      // Determine alert type from title if not provided
      let alertType = type;
      if (!type || type === 'info') {
        if (title && title.toLowerCase().includes('success')) {
          alertType = 'success';
        } else if (title && title.toLowerCase().includes('error')) {
          alertType = 'error';
        } else if (title && title.toLowerCase().includes('warning')) {
          alertType = 'warning';
        }
      }

      // Map buttons to include resolve callback
      const mappedButtons = (buttons || []).map((button) => ({
        ...button,
        onPress: () => {
          if (button.onPress) {
            button.onPress();
          }
          resolve(button.text || 'OK');
        },
      }));

      // If no buttons provided, add default OK button
      if (!mappedButtons || mappedButtons.length === 0) {
        mappedButtons.push({
          text: 'OK',
          onPress: () => resolve('OK'),
          style: 'default',
        });
      }

      setAlert({
        visible: true,
        title: title || '',
        message: message || '',
        buttons: mappedButtons,
        type: alertType,
      });
    });
  };

  const hideAlert = () => {
    setAlert((prev) => ({ ...prev, visible: false }));
  };

  // Register global alert function
  React.useEffect(() => {
    globalAlertFunction = showAlert;
    return () => {
      globalAlertFunction = null;
    };
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      <StyledAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        buttons={alert.buttons}
        type={alert.type}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
};

// Export global alert function
export const alert = (title, message, buttons, type) => {
  if (globalAlertFunction) {
    return globalAlertFunction(title, message, buttons, type);
  } else {
    // Fallback to native Alert
    const { Alert } = require('react-native');
    Alert.alert(title, message, buttons, type);
    return Promise.resolve();
  }
};

export default AlertContext;
