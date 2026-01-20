import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Dimensions } from 'react-native';

const TOUCH_AREA_HEIGHT = 160; // BUTTON_HEIGHT + 40

// Create the context
const EdgePanelContext = createContext();

// Custom hook to use the edge panel context
export const useEdgePanel = () => {
  const context = useContext(EdgePanelContext);
  if (!context) {
    throw new Error('useEdgePanel must be used within an EdgePanelProvider');
  }
  return context;
};

// Edge Panel Provider component
export const EdgePanelProvider = ({ children }) => {
  const [dimensions, setDimensions] = useState(() => {
    try {
      return Dimensions.get('window');
    } catch (error) {
      return { width: 0, height: 0 };
    }
  });
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isOnLeftEdge, setIsOnLeftEdge] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Update dimensions on mount and screen size changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    
    // Get initial dimensions
    try {
      const { width, height } = Dimensions.get('window');
      setDimensions({ width, height });
      // Set initial position based on dimensions
      const defaultY = height / 2 - TOUCH_AREA_HEIGHT / 2;
      setPosition(prev => prev.y === 0 ? { x: 0, y: defaultY } : prev);
    } catch (error) {
      console.error('Error getting dimensions:', error);
    }

    return () => subscription?.remove();
  }, []);

  // Load saved position on mount
  useEffect(() => {
    if (dimensions.width > 0 && dimensions.height > 0) {
      loadPosition();
    }
  }, [dimensions.width, dimensions.height]);

  const loadPosition = async () => {
    try {
      const saved = await AsyncStorage.getItem('edgePanelTriggerPosition');
      if (saved) {
        const { x, y } = JSON.parse(saved);
        setPosition({ x, y });
        // Determine which edge based on saved position
        const distanceToLeft = Math.abs(x - (-dimensions.width + 24));
        const distanceToRight = Math.abs(x - 0);
        const isLeft = distanceToLeft < distanceToRight;
        setIsOnLeftEdge(isLeft);
      } else {
        // Default position: right edge, vertically centered
        const defaultX = 0;
        const defaultY = dimensions.height / 2 - TOUCH_AREA_HEIGHT / 2;
        setPosition({ x: defaultX, y: defaultY });
        setIsOnLeftEdge(false);
      }
    } catch (error) {
      console.error('Error loading trigger position:', error);
      // Set default position on error
      const defaultX = 0;
      const defaultY = dimensions.height / 2 - TOUCH_AREA_HEIGHT / 2;
      setPosition({ x: defaultX, y: defaultY });
      setIsOnLeftEdge(false);
    } finally {
      setIsLoaded(true);
    }
  };

  const savePosition = async (x, y) => {
    try {
      const newPosition = { x, y };
      setPosition(newPosition);
      await AsyncStorage.setItem('edgePanelTriggerPosition', JSON.stringify(newPosition));
      
      // Update edge state
      const distanceToLeft = Math.abs(x - (-dimensions.width + 24));
      const distanceToRight = Math.abs(x - 0);
      const isLeft = distanceToLeft < distanceToRight;
      setIsOnLeftEdge(isLeft);
    } catch (error) {
      console.error('Error saving trigger position:', error);
    }
  };

  const value = {
    position,
    isOnLeftEdge,
    isLoaded,
    savePosition,
    loadPosition,
  };

  return (
    <EdgePanelContext.Provider value={value}>
      {children}
    </EdgePanelContext.Provider>
  );
};

// Default export
export default EdgePanelContext;
