import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useUi} from '../components/ui';

/** Ghost icon button for the app header (web header: h-9 w-9 ghost buttons). */
export function HeaderButton({icon, onPress, accessibilityLabel}: {icon: string; onPress: () => void; accessibilityLabel: string}) {
  const ui = useUi();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({pressed}) => [styles.button, pressed && {backgroundColor: ui.subtle}]}>
      <Ionicons name={icon} size={21} color={ui.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
});
