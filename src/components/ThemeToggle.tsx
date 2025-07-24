import React from 'react';
import {TouchableOpacity, Text, View, StyleSheet} from 'react-native';
import {useTheme} from '../contexts/ThemeContext';
import Ionicons from 'react-native-vector-icons/Ionicons';

interface ThemeToggleProps {
  variant?: 'button' | 'dropdown';
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'small';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'button',
  size = 'icon',
}) => {
  const {theme, setTheme, toggleTheme, isDark, isLight, isSystem, mounted} = useTheme();

  // Don't render until mounted to prevent hydration issues
  if (!mounted) {
    return (
      <View style={[styles.button, styles.ghost, getSizeStyle(size)]}>
        <View style={styles.iconPlaceholder} />
      </View>
    );
  }

  // Simple button toggle (light/dark only)
  if (variant === 'button') {
    return (
      <TouchableOpacity
        style={[styles.button, styles.ghost, getSizeStyle(size)]}
        onPress={toggleTheme}
        activeOpacity={0.7}
      >
        {isDark ? (
          <Ionicons name="sunny" size={getIconSize(size)} color="#ffffff" />
        ) : (
          <Ionicons name="moon" size={getIconSize(size)} color="#ffffff" />
        )}
      </TouchableOpacity>
    );
  }

  // For now, return button variant as dropdown is complex in React Native
  return (
    <TouchableOpacity
      style={[styles.button, styles.ghost, getSizeStyle(size)]}
      onPress={toggleTheme}
      activeOpacity={0.7}
    >
      {isDark ? (
        <Ionicons name="moon" size={getIconSize(size)} color="#ffffff" />
      ) : isLight ? (
        <Ionicons name="sunny" size={getIconSize(size)} color="#ffffff" />
      ) : (
        <Ionicons name="desktop" size={getIconSize(size)} color="#ffffff" />
      )}
    </TouchableOpacity>
  );
};

const getSizeStyle = (size: string) => {
  switch (size) {
    case 'sm':
      return styles.small;
    case 'lg':
      return styles.large;
    case 'small':
      return styles.small;
    default:
      return styles.default;
  }
};

const getIconSize = (size: string) => {
  switch (size) {
    case 'sm':
    case 'small':
      return 16;
    case 'lg':
      return 24;
    default:
      return 20;
  }
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  default: {
    padding: 8,
    minWidth: 40,
    minHeight: 40,
  },
  small: {
    padding: 6,
    minWidth: 32,
    minHeight: 32,
  },
  large: {
    padding: 12,
    minWidth: 48,
    minHeight: 48,
  },
  iconPlaceholder: {
    width: 20,
    height: 20,
  },
});

export default ThemeToggle; 