// Mobile port of floty-frontend-new/components/dashboard/operations/operations-settings-dialog.tsx:
// edit the area codes that group routes by the code at the start of their name.
import React, {useEffect, useState} from 'react';
import {KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Button, TextField, spacing, useToast, useUi} from '../../components/ui';
import {errorMessage} from '../../services/api.service';
import {insightsService, type RouteArea} from '../../services/insights.service';
import {SHEET_BOTTOM} from './DataSheet';
import {Skeleton} from './kit';

const CODE = /^[A-Za-z]{1,4}$/;

/** Same rule as the web: every row needs a unique 1–4 letter code and a name. */
function rowErrors(draft: RouteArea[]) {
  const codes = draft.map(area => area.code.trim().toUpperCase());
  return draft.map((area, index) => ({
    code: !area.code.trim() ? 'Required' : !CODE.test(area.code.trim()) ? '1 to 4 letters' : codes.indexOf(codes[index]) !== index ? 'Already used' : undefined,
    name: !area.name.trim() ? 'Required' : undefined,
  }));
}

export function AreasSheet({open, onClose, onSaved}: {open: boolean; onClose: () => void; onSaved: () => void}) {
  const ui = useUi();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<RouteArea[]>([]);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTouched(false);
    setLoading(true);
    insightsService
      .settings()
      .then(settings => setDraft(settings.areas))
      .catch(error => toast.error(errorMessage(error, 'Could not load the settings')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const errors = rowErrors(draft);
  const invalid = errors.some(error => error.code || error.name);
  const update = (index: number, patch: Partial<RouteArea>) => setDraft(current => current.map((item, i) => (i === index ? {...item, ...patch} : item)));

  const save = async () => {
    setTouched(true);
    if (invalid) return;
    setSaving(true);
    try {
      const settings = await insightsService.updateAreas(draft.map(area => ({code: area.code.trim().toUpperCase(), name: area.name.trim()})));
      setDraft(settings.areas);
      toast.success('Areas saved');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not save the areas'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, {backgroundColor: ui.surface, paddingBottom: SHEET_BOTTOM}]}>
          <View style={[styles.handle, {backgroundColor: ui.hairline}]} />
          <View style={styles.header}>
            <View style={{flex: 1}}>
              <Text style={[styles.title, {color: ui.text}]}>Areas</Text>
              <Text style={[styles.description, {color: ui.muted}]}>Area codes group routes by the code at the start of their name.</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={[styles.close, {backgroundColor: ui.subtle}]}>
              <Ionicons name="close" size={18} color={ui.text} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            <Text style={[styles.example, {color: ui.muted}]}>
              A route named <Text style={{color: ui.text, fontWeight: '600'}}>L-01 General Hospital</Text> belongs to the area with code{' '}
              <Text style={{color: ui.text, fontWeight: '600'}}>L</Text>. Routes whose name does not start with a code show under No area.
            </Text>
            {loading ? (
              Array.from({length: 3}, (_, index) => (
                <View key={index} style={styles.row}>
                  <Skeleton width={76} height={48} />
                  <Skeleton height={48} style={{flex: 1}} />
                </View>
              ))
            ) : (
              <>
                {draft.length === 0 && <Text style={[styles.none, {color: ui.muted}]}>No areas yet. Add one to start grouping routes.</Text>}
                {draft.map((area, index) => (
                  <View key={index} style={styles.row}>
                    <TextField
                      value={area.code}
                      onChangeText={code => update(index, {code: code.toUpperCase()})}
                      placeholder="L"
                      maxLength={4}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      accessibilityLabel={`Area ${index + 1} code`}
                      error={touched ? errors[index].code : undefined}
                      containerStyle={styles.codeField}
                      inputStyle={styles.codeInput}
                    />
                    <TextField
                      value={area.name}
                      onChangeText={name => update(index, {name})}
                      placeholder="Lahore"
                      maxLength={60}
                      autoCapitalize="words"
                      accessibilityLabel={`Area ${index + 1} name`}
                      error={touched ? errors[index].name : undefined}
                      containerStyle={styles.nameField}
                    />
                    <Pressable
                      onPress={() => setDraft(current => current.filter((_, i) => i !== index))}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove area ${area.code || index + 1}`}
                      style={({pressed}) => [styles.remove, pressed && {backgroundColor: ui.subtle}]}>
                      <Ionicons name="trash-outline" size={18} color={ui.muted} />
                    </Pressable>
                  </View>
                ))}
                {touched && invalid && (
                  <Text style={[styles.invalid, {color: ui.danger}]}>Each area needs a unique code of 1 to 4 letters and a name.</Text>
                )}
              </>
            )}
          </ScrollView>
          <View style={[styles.footer, {borderTopColor: ui.hairline}]}>
            <Button title="Add area" icon="add" variant="outline" size="sm" onPress={() => setDraft(current => [...current, {code: '', name: ''}])} disabled={loading} />
            <Button title="Save areas" size="sm" onPress={save} loading={saving} disabled={loading || (touched && invalid)} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.45)'},
  sheet: {maxHeight: '90%', borderTopLeftRadius: 22, borderTopRightRadius: 22},
  handle: {alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 10},
  header: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm},
  title: {fontSize: 17, fontWeight: '700'},
  description: {fontSize: 12, lineHeight: 17, marginTop: 3},
  close: {width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  body: {paddingHorizontal: spacing.lg, paddingBottom: spacing.md},
  example: {fontSize: 12, lineHeight: 18, marginBottom: spacing.md},
  none: {fontSize: 13, textAlign: 'center', paddingVertical: spacing.lg},
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.sm},
  codeField: {width: 76, marginBottom: 0},
  codeInput: {textAlign: 'center', fontWeight: '700', letterSpacing: 1},
  nameField: {flex: 1, marginBottom: 0},
  remove: {width: 40, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  invalid: {fontSize: 12, marginTop: spacing.xs},
  footer: {flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth},
});
