import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {radius, spacing, useToast, useUi} from '../ui';
import filesService, {FileAttachment, FileKindInfo, describeKindLimits} from '../../services/files.service';
import {errorMessage} from '../../services/api.service';
import {formatBytes} from '../../utils/format';

/** Opens an attachment in the system viewer (web AttachmentLink). */
export function AttachmentLink({attachment}: {attachment: Pick<FileAttachment, 'originalName' | 'size' | 'url'>}) {
  const ui = useUi();
  const toast = useToast();
  const available = !!attachment.url;
  const open = async () => {
    if (!attachment.url) return;
    try {
      await Linking.openURL(attachment.url);
    } catch {
      toast.error('Could not open this file on your device.');
    }
  };
  return (
    <Pressable
      onPress={open}
      disabled={!available}
      accessibilityRole="link"
      accessibilityLabel={`Open ${attachment.originalName}`}
      style={({pressed}) => [styles.link, {borderColor: ui.hairline, backgroundColor: ui.surface}, pressed && {opacity: 0.7}]}>
      <View style={[styles.linkIcon, {backgroundColor: ui.subtle}]}>
        <Ionicons name="document-text-outline" size={16} color={ui.muted} />
      </View>
      <View style={{flex: 1}}>
        <Text style={{color: available ? ui.text : ui.muted, fontWeight: '600'}} numberOfLines={1}>
          {attachment.originalName}
        </Text>
        <Text style={{color: ui.muted, fontSize: 12}}>{available ? formatBytes(attachment.size) : 'Not available'}</Text>
      </View>
      {available && <Ionicons name="open-outline" size={18} color={ui.muted} />}
    </Pressable>
  );
}

/**
 * Picks a photo from the library and uploads it as `kind` (web FileUploader). Mobile pickers
 * offer photos; other allowed types (e.g. PDF) can still be attached from the web app.
 */
export function AttachmentPicker({
  kind,
  label = 'Attachment (optional)',
  value,
  onChange,
  onBusyChange,
  ownerId,
}: {
  kind: string;
  label?: string;
  value: FileAttachment | null;
  onChange: (file: FileAttachment | null) => void;
  onBusyChange?: (busy: boolean) => void;
  ownerId?: number;
}) {
  const ui = useUi();
  const [kindInfo, setKindInfo] = useState<FileKindInfo | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    filesService.getKind(kind).then(setKindInfo).catch(() => setKindInfo(null));
  }, [kind]);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onBusyChange?.(busy);
  };

  const pick = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Allow photo access in your device settings to attach a picture.');
      return;
    }
    const allowsVideo = !!kindInfo?.mimeTypes.some(type => type.startsWith('video/'));
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: allowsVideo ? ['images', 'videos'] : ['images'],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const type = asset.mimeType || (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
    setBusy(true);
    try {
      const uploaded = await filesService.upload(
        kind,
        {
          uri: asset.uri,
          name: asset.fileName || `attachment-${Date.now()}.${type.split('/')[1] || 'jpg'}`,
          type,
          size: asset.fileSize,
        },
        ownerId,
      );
      onChange(uploaded);
    } catch (err) {
      setError(errorMessage(err, 'The upload failed. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.picker}>
      <Text style={[styles.label, {color: ui.text}]}>{label}</Text>
      {value ? (
        <View style={[styles.link, {borderColor: ui.hairline, backgroundColor: ui.surface}]}>
          <View style={[styles.linkIcon, {backgroundColor: ui.tone('success').bg}]}>
            <Ionicons name="checkmark" size={16} color={ui.tone('success').fg} />
          </View>
          <View style={{flex: 1}}>
            <Text style={{color: ui.text, fontWeight: '600'}} numberOfLines={1}>
              {value.originalName}
            </Text>
            <Text style={{color: ui.muted, fontSize: 12}}>{formatBytes(value.size)}</Text>
          </View>
          <Pressable onPress={() => onChange(null)} hitSlop={10} accessibilityLabel="Remove attachment">
            <Ionicons name="close-circle" size={20} color={ui.muted} />
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={pick}
          disabled={uploading}
          accessibilityRole="button"
          accessibilityLabel="Add an attachment"
          style={({pressed}) => [styles.drop, {borderColor: ui.hairline}, pressed && {opacity: 0.7}]}>
          {uploading ? (
            <ActivityIndicator color={ui.primary} />
          ) : (
            <Ionicons name="cloud-upload-outline" size={20} color={ui.primary} />
          )}
          <View style={{flex: 1}}>
            <Text style={{color: ui.text, fontWeight: '600'}}>{uploading ? 'Uploading…' : 'Add a photo'}</Text>
            {!!kindInfo && <Text style={{color: ui.muted, fontSize: 12}}>{describeKindLimits(kindInfo)}</Text>}
          </View>
        </Pressable>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  link: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm},
  linkIcon: {width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  picker: {marginBottom: spacing.lg},
  label: {fontSize: 13, fontWeight: '600'},
  drop: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm},
  error: {color: '#dc2626', fontSize: 12, marginTop: 5},
});
