import React, {useState} from 'react';
import {Pressable, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTheme} from '../contexts/ThemeContext';
import type {ThemeMode} from '../config/theme';
import {SelectSheet, useUi} from './ui';

interface ThemeToggleProps {
  /** Kept for existing call sites; the control always opens the light / dark / system choice. */
  variant?: 'button' | 'dropdown';
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'small';
}

const OPTIONS: {value: ThemeMode; label: string; description: string}[] = [
  {value: 'light', label: 'Light', description: 'Always use the light theme'},
  {value: 'dark', label: 'Dark', description: 'Always use the dark theme'},
  {value: 'system', label: 'System', description: "Follow this phone's setting"},
];

const ICON: Record<ThemeMode, string> = {light: 'sunny-outline', dark: 'moon-outline', system: 'phone-portrait-outline'};

/** Theme picker for the app header (web ThemeToggle dropdown: light, dark or system). */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({size = 'icon'}) => {
  const ui = useUi();
  const {theme, setTheme, mounted} = useTheme();
  const [open, setOpen] = useState(false);
  const small = size === 'sm' || size === 'small';
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={!mounted}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Theme: ${theme}. Switch between light, dark and system theme`}
        style={({pressed}) => [styles.button, small && styles.small, pressed && {backgroundColor: ui.subtle}]}>
        <Ionicons name={ICON[theme]} size={small ? 19 : 21} color={ui.text} />
      </Pressable>
      <SelectSheet
        visible={open}
        title="Theme"
        options={OPTIONS}
        value={theme}
        onClose={() => setOpen(false)}
        onSelect={value => {
          if (value) setTheme(value);
          setOpen(false);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  button: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  small: {width: 36, height: 36},
});

export default ThemeToggle;
