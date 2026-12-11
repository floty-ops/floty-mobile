import React, {useRef, useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FlotyLogo from '../components/FlotyLogo';
import {useAuth} from '../contexts/AuthContext';
import authService from '../services/auth.service';
import {errorMessage} from '../services/api.service';
import {Button, TextField, spacing, useUi} from '../components/ui';

const EMAIL = /^\S+@\S+\.\S+$/;

/** Sign in and password reset (web app/login and app/forgot-password). */
const LoginScreen: React.FC = () => {
  const ui = useUi();
  const {login, isLoading: authLoading, sessionExpired} = useAuth();
  const passwordRef = useRef<TextInput>(null);

  // Demo credentials are a development convenience only; release builds start empty.
  const [email, setEmail] = useState(__DEV__ ? 'demo@floty.ai' : '');
  const [password, setPassword] = useState(__DEV__ ? '12345678' : '');
  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{email?: string; password?: string}>({});

  const busy = isLoading || authLoading;

  const editEmail = (text: string) => {
    setEmail(text);
    setError(null);
    if (fieldErrors.email) setFieldErrors(current => ({...current, email: undefined}));
  };
  const editPassword = (text: string) => {
    setPassword(text);
    setError(null);
    if (fieldErrors.password) setFieldErrors(current => ({...current, password: undefined}));
  };

  const handleLogin = async () => {
    const trimmed = email.trim();
    const next = {
      email: !trimmed ? 'Enter your email.' : !EMAIL.test(trimmed) ? 'Enter a valid email address.' : undefined,
      password: !password ? 'Enter your password.' : undefined,
    };
    setFieldErrors(next);
    if (next.email || next.password) return;

    setIsLoading(true);
    setError(null);
    try {
      await login({email: trimmed, password});
      // AuthContext switches to the signed-in app on success.
    } catch (err: any) {
      setError(err?.status === 401 ? 'Invalid email or password' : errorMessage(err, 'Invalid email or password'));
    } finally {
      setIsLoading(false);
    }
  };

  const requestReset = async () => {
    const trimmed = email.trim();
    if (!EMAIL.test(trimmed)) {
      setFieldErrors({email: 'Enter a valid email address.'});
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await authService.forgotPassword(trimmed);
      setMode('sent');
    } catch (err) {
      setError(errorMessage(err, 'Could not send the reset link. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (next: 'login' | 'forgot') => {
    setMode(next);
    setError(null);
    setFieldErrors({});
  };

  const sent = mode === 'sent';
  const title = mode === 'login' ? 'Welcome back' : sent ? 'Check your email' : 'Reset your password';
  const description =
    mode === 'login'
      ? 'Sign in to see your fleet, jobs and attendance.'
      : sent
        ? `If an account exists for ${email.trim()}, we've sent a link to choose a new password. Open the email, follow the link, then sign in with your new password.`
        : "Enter the email you sign in with and we'll send you a link to choose a new password.";

  return (
    <KeyboardAvoidingView style={[styles.container, {backgroundColor: ui.background}]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={styles.logo}>
          <FlotyLogo size={70} />
        </View>

        <View style={styles.form}>
          <Text style={[styles.title, {color: ui.text}]} accessibilityRole="header">
            {title}
          </Text>
          <Text style={[styles.subtitle, {color: ui.muted}]}>{description}</Text>

          {mode === 'login' && sessionExpired && !error && (
            <Alert tone="info" text="Your session expired. Sign in again to continue where you left off." />
          )}
          {!!error && <Alert tone="danger" text={error} />}

          {!sent && (
            <TextField
              label="Email"
              icon="mail-outline"
              value={email}
              onChangeText={editEmail}
              placeholder="you@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!busy}
              error={fieldErrors.email}
              returnKeyType={mode === 'login' ? 'next' : 'send'}
              onSubmitEditing={() => (mode === 'login' ? passwordRef.current?.focus() : requestReset())}
              submitBehavior={mode === 'login' ? 'submit' : 'blurAndSubmit'}
            />
          )}

          {mode === 'login' && (
            <>
              <TextField
                ref={passwordRef}
                label="Password"
                icon="lock-closed-outline"
                password
                value={password}
                onChangeText={editPassword}
                placeholder="Your password"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                editable={!busy}
                error={fieldErrors.password}
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                containerStyle={styles.passwordField}
              />
              <Pressable onPress={() => switchMode('forgot')} disabled={busy} hitSlop={8} accessibilityRole="link" style={styles.forgot}>
                <Text style={[styles.forgotText, {color: ui.muted}]}>Forgot password?</Text>
              </Pressable>
              <Button title={busy ? 'Signing in…' : 'Sign in'} icon={busy ? undefined : 'arrow-forward'} onPress={handleLogin} loading={busy} style={styles.submit} />
            </>
          )}

          {mode === 'forgot' && (
            <>
              <Button title="Send reset link" onPress={requestReset} loading={busy} style={styles.submit} />
              <Pressable onPress={() => switchMode('login')} disabled={busy} hitSlop={8} accessibilityRole="button" style={styles.link}>
                <Text style={[styles.linkText, {color: ui.primaryInk}]}>Back to sign in</Text>
              </Pressable>
            </>
          )}

          {sent && <Button title="Back to sign in" onPress={() => switchMode('login')} style={styles.submit} />}
        </View>

        <Text style={[styles.footer, {color: ui.muted}]}>© {new Date().getFullYear()} Floty. All rights reserved.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

function Alert({tone, text}: {tone: 'info' | 'danger'; text: string}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={[styles.alert, {backgroundColor: t.bg, borderColor: `${t.solid}40`}]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Ionicons name={tone === 'danger' ? 'alert-circle' : 'information-circle'} size={18} color={t.fg} />
      <Text style={[styles.alertText, {color: t.fg}]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  scroll: {flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: 96, paddingBottom: spacing.lg},
  logo: {alignItems: 'center', paddingBottom: 36},
  form: {flex: 1},
  title: {fontSize: 26, fontWeight: '700', textAlign: 'center', letterSpacing: -0.5},
  subtitle: {fontSize: 15, textAlign: 'center', lineHeight: 22, marginTop: 8, marginBottom: 28},
  alert: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: 10, borderWidth: 1, marginBottom: spacing.lg},
  alertText: {flex: 1, fontSize: 14, lineHeight: 20},
  passwordField: {marginBottom: spacing.sm},
  forgot: {alignSelf: 'flex-end', paddingVertical: 4},
  forgotText: {fontSize: 13, fontWeight: '600'},
  submit: {marginTop: spacing.lg},
  link: {alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 8},
  linkText: {fontSize: 14, fontWeight: '600'},
  footer: {fontSize: 12, textAlign: 'center', marginTop: spacing.xl},
});

export default LoginScreen;
