import React, {forwardRef, useMemo, useState} from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {radius, spacing, useUi} from './tokens';
import {toIsoDate} from '../../utils/format';

export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Search',
  style,
  autoFocus,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
}) {
  const ui = useUi();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.search,
        {backgroundColor: ui.surface, borderColor: focused ? ui.primary : ui.inputBorder},
        focused && {shadowColor: ui.primary, ...styles.focusGlow},
        style,
      ]}>
      <Ionicons name="search" size={17} color={ui.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={ui.muted}
        style={[styles.searchInput, {color: ui.text}]}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={placeholder}
        selectionColor={ui.primary}
      />
      {!!value && (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={18} color={ui.muted} />
        </Pressable>
      )}
    </View>
  );
}

export interface TextFieldProps
  extends Omit<TextInputProps, 'value' | 'onChangeText' | 'style' | 'editable' | 'placeholderTextColor'> {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  hint?: string;
  editable?: boolean;
  required?: boolean;
  /** Text shown at the right of the label, e.g. a character counter. */
  counter?: string;
  /** Ionicons name shown inside the field on the left. */
  icon?: string;
  /** Adds a show/hide button; implies secureTextEntry while hidden. */
  password?: boolean;
  /** Content inside the field on the right (unit, button). */
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

/**
 * The app's text input (web <Input> + <Label>): label, required mark, focus ring, inline error
 * with icon, hint, optional leading icon and password visibility toggle. Forward a ref to move
 * focus between fields with returnKeyType="next" + onSubmitEditing.
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    value,
    onChangeText,
    error,
    hint,
    multiline,
    editable = true,
    required,
    counter,
    icon,
    password,
    secureTextEntry,
    right,
    containerStyle,
    inputStyle,
    onFocus,
    onBlur,
    ...inputProps
  },
  ref,
) {
  const ui = useUi();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const borderColor = error ? ui.danger : focused ? ui.primary : ui.inputBorder;
  const hidden = password ? !revealed : secureTextEntry;
  return (
    <View style={[styles.field, containerStyle]}>
      {(!!label || !!counter) && (
        <View style={styles.labelRow}>
          {!!label && (
            <Text style={[styles.label, {color: ui.text}]}>
              {label}
              {required && <Text style={{color: ui.danger}}> *</Text>}
            </Text>
          )}
          {!!counter && <Text style={[styles.counter, {color: ui.muted}]}>{counter}</Text>}
        </View>
      )}
      <View
        style={[
          styles.inputBox,
          multiline && styles.inputBoxMultiline,
          {borderColor, backgroundColor: editable ? ui.surface : ui.subtle},
          focused && !error && {shadowColor: ui.primary, ...styles.focusGlow},
        ]}>
        {!!icon && (
          <Ionicons name={icon} size={18} color={focused ? ui.primary : ui.muted} style={multiline ? styles.iconTop : undefined} />
        )}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={ui.muted}
          multiline={multiline}
          editable={editable}
          secureTextEntry={hidden}
          selectionColor={ui.primary}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          accessibilityLabel={inputProps.accessibilityLabel ?? label ?? inputProps.placeholder}
          accessibilityHint={error || hint}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            {color: editable ? ui.text : ui.muted},
            inputStyle,
          ]}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...inputProps}
        />
        {password && (
          <Pressable
            onPress={() => setRevealed(current => !current)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}>
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={ui.muted} />
          </Pressable>
        )}
        {right}
      </View>
      {!!error && (
        <View style={styles.messageRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={ui.danger} />
          <Text style={[styles.error, {color: ui.danger}]}>{error}</Text>
        </View>
      )}
      {!error && !!hint && <Text style={[styles.hint, {color: ui.muted}]}>{hint}</Text>}
    </View>
  );
});

/** Date-only field (YYYY-MM-DD) using the platform date picker; web <DatePicker>. */
export function DateField({
  label,
  value,
  onChange,
  min,
  max,
  error,
  required,
  placeholder = 'Select a date',
  compact,
  style,
}: {
  label?: string;
  /** YYYY-MM-DD */
  value: string | null;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  /** Smaller, label-less trigger for toolbars. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const ui = useUi();
  const [open, setOpen] = useState(false);
  const parse = (iso?: string | null) => (iso ? new Date(`${iso}T00:00:00`) : undefined);
  const current = parse(value) ?? new Date();
  const shown = value
    ? parse(value)!.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})
    : placeholder;
  const pick = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && date) onChange(toIsoDate(date));
  };
  return (
    <View style={[!compact && styles.field, style]}>
      {!!label && (
        <Text style={[styles.label, styles.labelSpacing, {color: ui.text}]}>
          {label}
          {required && <Text style={{color: ui.danger}}> *</Text>}
        </Text>
      )}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Date'}: ${shown}`}
        style={({pressed}) => [
          styles.inputBox,
          compact && styles.inputBoxCompact,
          {borderColor: error ? ui.danger : open ? ui.primary : ui.inputBorder, backgroundColor: ui.surface},
          pressed && {backgroundColor: ui.subtle},
        ]}>
        <Ionicons name="calendar-outline" size={compact ? 15 : 18} color={ui.muted} />
        <Text style={[styles.dateText, compact && styles.dateTextCompact, {color: value ? ui.text : ui.muted}]} numberOfLines={1}>
          {shown}
        </Text>
      </Pressable>
      {!!error && (
        <View style={styles.messageRow}>
          <Ionicons name="alert-circle" size={14} color={ui.danger} />
          <Text style={[styles.error, {color: ui.danger}]}>{error}</Text>
        </View>
      )}
      {open && Platform.OS === 'android' && (
        <DateTimePicker value={current} mode="date" minimumDate={parse(min)} maximumDate={parse(max)} onChange={pick} />
      )}
      {Platform.OS === 'ios' && (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <View style={[styles.sheet, {backgroundColor: ui.surface}]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, {color: ui.text}]}>{label ?? 'Date'}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button">
                <Text style={{color: ui.primaryInk, fontWeight: '700', fontSize: 15}}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={current}
              mode="date"
              display="inline"
              minimumDate={parse(min)}
              maximumDate={parse(max)}
              onChange={pick}
              accentColor={ui.primary}
              themeVariant={ui.isDark ? 'dark' : 'light'}
            />
          </View>
        </Modal>
      )}
    </View>
  );
}

export interface ChipOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

/** Horizontally scrolling single-select chips (mobile stand-in for web filter selects). */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const ui = useUi();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, style]}>
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{selected: active}}
            style={[
              styles.chip,
              {borderColor: active ? ui.primary : ui.hairline, backgroundColor: active ? ui.primary : ui.surface},
            ]}>
            <Text style={[styles.chipText, {color: active ? '#ffffff' : ui.text}]}>{option.label}</Text>
            {option.count !== undefined && (
              <Text style={[styles.chipCount, {color: active ? '#ffffffcc' : ui.muted}]}>{option.count}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: {value: T; label: string; icon?: string}[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const ui = useUi();
  return (
    <View style={[styles.segmented, {backgroundColor: ui.subtle, borderColor: ui.hairline}]} accessibilityRole="radiogroup">
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{checked: active, disabled}}
            style={[styles.segment, active && [styles.segmentActive, {backgroundColor: ui.surface}]]}>
            {option.icon && <Ionicons name={option.icon} size={14} color={active ? ui.primary : ui.muted} />}
            <Text style={[styles.segmentText, {color: active ? ui.text : ui.muted}]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface SelectOption<T = string> {
  value: T;
  label: string;
  description?: string;
}

/** A tappable field that opens a searchable bottom sheet (web Select / SearchableSelect). */
export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  searchable,
  error,
  required,
  disabled,
  allowClear,
}: {
  label: string;
  value: T | null | undefined;
  options: SelectOption<T>[];
  onChange: (value: T | null) => void;
  placeholder?: string;
  searchable?: boolean;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
}) {
  const ui = useUi();
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, styles.labelSpacing, {color: ui.text}]}>
        {label}
        {required && <Text style={{color: ui.danger}}> *</Text>}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label || placeholder}`}
        style={[
          styles.inputBox,
          {borderColor: error ? ui.danger : open ? ui.primary : ui.inputBorder, backgroundColor: disabled ? ui.subtle : ui.surface},
        ]}>
        <Text style={{flex: 1, color: selected ? ui.text : ui.muted, fontSize: 15}} numberOfLines={1}>
          {selected?.label || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={ui.muted} />
      </Pressable>
      {!!error && (
        <View style={styles.messageRow}>
          <Ionicons name="alert-circle" size={14} color={ui.danger} />
          <Text style={[styles.error, {color: ui.danger}]}>{error}</Text>
        </View>
      )}
      <SelectSheet
        visible={open}
        title={label}
        options={options}
        value={value ?? null}
        searchable={searchable}
        onClose={() => setOpen(false)}
        onSelect={next => {
          onChange(next);
          setOpen(false);
        }}
        allowClear={allowClear}
      />
    </View>
  );
}

export function SelectSheet<T extends string | number>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  searchable,
  allowClear,
}: {
  visible: boolean;
  title: string;
  options: SelectOption<T>[];
  value: T | null;
  onSelect: (value: T | null) => void;
  onClose: () => void;
  searchable?: boolean;
  allowClear?: boolean;
}) {
  const ui = useUi();
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      option => option.label.toLowerCase().includes(term) || option.description?.toLowerCase().includes(term),
    );
  }, [options, query]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, {backgroundColor: ui.surface}]}>
        <View style={[styles.sheetHandle, {backgroundColor: ui.hairline}]} />
        <View style={styles.sheetHeader}>
          <Text style={[styles.sheetTitle, {color: ui.text}]}>{title}</Text>
          {allowClear && value !== null && (
            <Pressable onPress={() => onSelect(null)} hitSlop={8}>
              <Text style={{color: ui.primary, fontWeight: '600'}}>Clear</Text>
            </Pressable>
          )}
        </View>
        {searchable && (
          <SearchInput value={query} onChangeText={setQuery} placeholder={`Search ${title.toLowerCase()}`} style={styles.sheetSearch} />
        )}
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.value)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={[styles.sheetEmpty, {color: ui.muted}]}>No matches</Text>}
          renderItem={({item}) => {
            const active = item.value === value;
            return (
              <Pressable
                onPress={() => onSelect(item.value)}
                accessibilityRole="button"
                accessibilityState={{selected: active}}
                style={({pressed}) => [styles.option, {borderBottomColor: ui.hairline}, pressed && {backgroundColor: ui.subtle}]}>
                <View style={{flex: 1}}>
                  <Text style={{color: ui.text, fontSize: 15, fontWeight: active ? '700' : '500'}}>{item.label}</Text>
                  {!!item.description && <Text style={{color: ui.muted, fontSize: 12, marginTop: 2}}>{item.description}</Text>}
                </View>
                {active && <Ionicons name="checkmark" size={20} color={ui.primary} />}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: {flex: 1, fontSize: 15, paddingVertical: 0},
  field: {marginBottom: spacing.lg},
  labelRow: {flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 7},
  label: {fontSize: 13, fontWeight: '600'},
  labelSpacing: {marginBottom: 7},
  counter: {fontSize: 11},
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  inputBoxMultiline: {alignItems: 'flex-start', paddingVertical: spacing.sm},
  inputBoxCompact: {minHeight: 38, borderRadius: radius.sm, paddingHorizontal: 10, gap: 6},
  focusGlow: {shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: {width: 0, height: 0}},
  input: {flex: 1, fontSize: 15, paddingVertical: Platform.OS === 'ios' ? 13 : 10},
  inputMultiline: {minHeight: 104},
  iconTop: {marginTop: 4},
  messageRow: {flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6},
  error: {flex: 1, fontSize: 12, fontWeight: '500'},
  hint: {fontSize: 12, marginTop: 6, lineHeight: 17},
  dateText: {flex: 1, fontSize: 15},
  dateTextCompact: {fontSize: 13, fontWeight: '500'},
  chips: {gap: spacing.sm, paddingVertical: 2},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: radius.pill, borderWidth: 1},
  chipText: {fontSize: 13, fontWeight: '600'},
  chipCount: {fontSize: 12, fontWeight: '600'},
  segmented: {flexDirection: 'row', borderRadius: radius.md, borderWidth: 1, padding: 3},
  segment: {flex: 1, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 9},
  segmentActive: {shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: {width: 0, height: 1}, elevation: 1},
  segmentText: {fontSize: 13, fontWeight: '600'},
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)'},
  sheet: {maxHeight: '75%', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 24},
  sheetHandle: {alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 10},
  sheetHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md},
  sheetTitle: {fontSize: 17, fontWeight: '700'},
  sheetSearch: {marginHorizontal: spacing.lg, marginBottom: spacing.sm},
  sheetEmpty: {textAlign: 'center', padding: spacing.xl},
  option: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth},
});
