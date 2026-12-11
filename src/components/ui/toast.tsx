import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {Alert, Animated, Pressable, StyleSheet, Text} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {radius, spacing} from './tokens';

type ToastKind = 'success' | 'error' | 'info';
interface ToastMessage {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const KIND_STYLE: Record<ToastKind, {bg: string; icon: string}> = {
  success: {bg: '#065f46', icon: 'checkmark-circle'},
  error: {bg: '#9f1239', icon: 'alert-circle'},
  info: {bg: '#1f2937', icon: 'information-circle'},
};

/** Lightweight equivalent of the web app's sonner toasts: one message at a time, auto-dismissed. */
export function ToastProvider({children}: {children: React.ReactNode}) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const dismiss = useCallback(() => {
    Animated.timing(opacity, {toValue: 0, duration: 180, useNativeDriver: true}).start(() => setToast(null));
  }, [opacity]);

  const show = useCallback(
    (kind: ToastKind, message: string) => {
      if (timer.current) clearTimeout(timer.current);
      counter.current += 1;
      setToast({id: counter.current, kind, message});
      opacity.setValue(0);
      Animated.timing(opacity, {toValue: 1, duration: 180, useNativeDriver: true}).start();
      timer.current = setTimeout(dismiss, kind === 'error' ? 4500 : 2800);
    },
    [dismiss, opacity],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: message => show('success', message),
      error: message => show('error', message),
      info: message => show('info', message),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            // Just below the status bar, over the header.
            {top: insets.top + 8, opacity, transform: [{translateY: opacity.interpolate({inputRange: [0, 1], outputRange: [-12, 0]})}]},
          ]}>
          <Pressable
            onPress={dismiss}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[styles.toast, {backgroundColor: KIND_STYLE[toast.kind].bg}]}>
            <Ionicons name={KIND_STYLE[toast.kind].icon} size={20} color="#ffffff" />
            <Text style={styles.text}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}

/** Native confirmation dialog (web ConfirmDialog). Resolves true when the user confirms. */
export function confirm({
  title,
  message,
  confirmLabel = 'Confirm',
  destructive,
}: {
  title: string;
  message?: string;
  confirmLabel?: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      title,
      message,
      [
        {text: 'Cancel', style: 'cancel', onPress: () => resolve(false)},
        {text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true)},
      ],
      {cancelable: true, onDismiss: () => resolve(false)},
    );
  });
}

const styles = StyleSheet.create({
  wrap: {position: 'absolute', left: spacing.lg, right: spacing.lg, zIndex: 1000, elevation: 20},
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 4},
  },
  text: {flex: 1, color: '#ffffff', fontSize: 14, fontWeight: '600', lineHeight: 19},
});
