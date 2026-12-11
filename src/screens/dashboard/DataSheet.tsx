// Mobile version of floty-frontend-new/components/dashboard/data-sheet.tsx: a searchable list
// that opens over the dashboard so the user can look through a module without leaving the page.
import React, {useMemo, useState} from 'react';
import {FlatList, Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Button, SearchInput, spacing, tabular, useUi} from '../../components/ui';
import {Skeleton} from './kit';

/** Room for the iOS home indicator / Android gesture bar under the sheet's last control. */
export const SHEET_BOTTOM = Platform.OS === 'ios' ? 30 : 16;

export interface DataSheetProps<T> {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  rows: T[];
  rowKey: (row: T) => string | number;
  renderRow: (row: T) => React.ReactNode;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyText: string;
  summary?: string | null;
  /** Opens the module's own screen (only when the user may open it on mobile). */
  onOpenPage?: () => void;
  pageLabel?: string;
}

export function DataSheet<T>({
  open,
  onClose,
  title,
  description,
  rows,
  rowKey,
  renderRow,
  searchText,
  searchPlaceholder = 'Search',
  loading,
  error,
  onRetry,
  emptyText,
  summary,
  onOpenPage,
  pageLabel = 'Open page',
}: DataSheetProps<T>) {
  const ui = useUi();
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const filtered = useMemo(
    () => (term && searchText ? rows.filter(row => searchText(row).toLowerCase().includes(term)) : rows),
    [rows, term, searchText],
  );

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close" />
      <View style={[styles.sheet, {backgroundColor: ui.surface, paddingBottom: SHEET_BOTTOM}]}>
        <View style={[styles.handle, {backgroundColor: ui.hairline}]} />
        <View style={styles.header}>
          <View style={{flex: 1}}>
            <Text style={[styles.title, {color: ui.text}]}>{title}</Text>
            {!!description && <Text style={[styles.description, {color: ui.muted}]}>{description}</Text>}
          </View>
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={[styles.close, {backgroundColor: ui.subtle}]}>
            <Ionicons name="close" size={18} color={ui.text} />
          </Pressable>
        </View>
        {!!searchText && rows.length > 0 && (
          <SearchInput value={query} onChangeText={setQuery} placeholder={searchPlaceholder} style={styles.search} />
        )}
        <View style={[styles.meta, {borderBottomColor: ui.hairline}]}>
          <Text style={[styles.metaText, tabular, {color: ui.muted}]}>
            {loading ? 'Loading…' : term ? `${filtered.length} of ${rows.length}` : `${rows.length} total`}
            {!!summary && !loading ? ` · ${summary}` : ''}
          </Text>
        </View>
        {loading ? (
          <View style={styles.skeletons}>
            {Array.from({length: 5}, (_, index) => (
              <View key={index} style={styles.skeletonRow}>
                <Skeleton width="55%" height={13} />
                <Skeleton width="35%" height={11} style={{marginTop: 8}} />
              </View>
            ))}
          </View>
        ) : error ? (
          <View style={styles.state}>
            <Ionicons name="cloud-offline-outline" size={28} color={ui.muted} />
            <Text style={[styles.stateText, {color: ui.text}]}>{error}</Text>
            {onRetry && <Button title="Try again" icon="refresh" variant="outline" size="sm" onPress={onRetry} />}
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={row => String(rowKey(row))}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={Separator}
            renderItem={({item}) => <View style={styles.row}>{renderRow(item)}</View>}
            ListEmptyComponent={
              <View style={styles.state}>
                <Text style={[styles.stateText, {color: ui.muted}]}>{term ? `Nothing matches "${query.trim()}".` : emptyText}</Text>
              </View>
            }
          />
        )}
        {onOpenPage && (
          <View style={[styles.footer, {borderTopColor: ui.hairline}]}>
            <Button
              title={pageLabel}
              icon="open-outline"
              variant="outline"
              onPress={() => {
                close();
                onOpenPage();
              }}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

function Separator() {
  const ui = useUi();
  return <View style={[styles.separator, {backgroundColor: ui.hairline}]} />;
}

/** Two-line cell used in sheet rows: bold title, muted subtitle, right-aligned trailing node. */
export function SheetRow({title, subtitle, trailing, children}: {title: string; subtitle?: string | null; trailing?: React.ReactNode; children?: React.ReactNode}) {
  const ui = useUi();
  return (
    <View>
      <View style={styles.sheetRowTop}>
        <View style={{flex: 1, minWidth: 0}}>
          <Text style={[styles.rowTitle, {color: ui.text}]} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={[styles.rowSubtitle, {color: ui.muted}]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {trailing}
      </View>
      {children}
    </View>
  );
}

/** "Label value" pairs under a sheet row. */
export function SheetFacts({facts}: {facts: [string, React.ReactNode][]}) {
  const ui = useUi();
  return (
    <View style={styles.facts}>
      {facts.map(([label, value]) => (
        <View key={label} style={styles.fact}>
          <Text style={[styles.factLabel, {color: ui.muted}]}>{label}</Text>
          {typeof value === 'string' || typeof value === 'number' ? (
            <Text style={[styles.factValue, tabular, {color: ui.text}]} numberOfLines={1}>
              {value}
            </Text>
          ) : (
            value
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.45)'},
  sheet: {maxHeight: '88%', minHeight: '50%', borderTopLeftRadius: 22, borderTopRightRadius: 22},
  handle: {alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 10},
  header: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm},
  title: {fontSize: 17, fontWeight: '700', letterSpacing: -0.2},
  description: {fontSize: 12, lineHeight: 17, marginTop: 3},
  close: {width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  search: {marginHorizontal: spacing.lg, marginTop: spacing.xs},
  meta: {paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth},
  metaText: {fontSize: 12},
  skeletons: {padding: spacing.lg, gap: spacing.lg},
  skeletonRow: {},
  separator: {height: StyleSheet.hairlineWidth, marginLeft: spacing.lg},
  row: {paddingHorizontal: spacing.lg, paddingVertical: 12},
  state: {alignItems: 'center', gap: spacing.md, padding: spacing.xl},
  stateText: {fontSize: 14, textAlign: 'center', lineHeight: 20},
  footer: {paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth},
  sheetRowTop: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  rowTitle: {fontSize: 15, fontWeight: '600'},
  rowSubtitle: {fontSize: 12, marginTop: 2},
  facts: {flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: 6, marginTop: 8},
  fact: {flexDirection: 'row', alignItems: 'center', gap: 5},
  factLabel: {fontSize: 12},
  factValue: {fontSize: 12, fontWeight: '600'},
});
