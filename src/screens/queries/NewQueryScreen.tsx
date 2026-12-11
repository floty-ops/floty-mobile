import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text} from 'react-native';
import {Button, SegmentedControl, TextField, spacing, useToast, useUi} from '../../components/ui';
import {AttachmentPicker} from '../../components/files/Attachments';
import complaintService, {ComplaintPriority} from '../../services/complaint.service';
import type {FileAttachment} from '../../services/files.service';
import {errorMessage} from '../../services/api.service';
import {useNavigation} from '../../navigation/NavigationContext';
import {COMPLAINT_PRIORITIES, COMPLAINT_PRIORITY_HINT} from './complaintMeta';
import {titleCase} from '../../utils/format';

// Same rules as the web NewRequestDialog.
const TITLE_MIN = 3;
const DESCRIPTION_MIN = 10;

const NewQueryScreen: React.FC = () => {
  const ui = useUi();
  const nav = useNavigation();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('medium');
  const [attachment, setAttachment] = useState<FileAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);

  const descriptionLength = description.trim().length;
  const titleOk = title.trim().length >= TITLE_MIN;
  const descriptionOk = descriptionLength >= DESCRIPTION_MIN;
  const formValid = titleOk && descriptionOk;

  const submit = async () => {
    setTouched(true);
    if (!formValid) {
      toast.error('Add a title and at least 10 characters of description');
      return;
    }
    setSubmitting(true);
    try {
      const created = await complaintService.createComplaint({
        title: title.trim(),
        description: description.trim(),
        priority,
        attachmentFileId: attachment?.fileId,
      });
      toast.success('Request submitted');
      nav.replace('query-detail', {id: created.id});
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to submit request'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{backgroundColor: ui.colors.background}}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.intro, {color: ui.muted}]}>
          Describe what you need. Your support team will see it and reply here.
        </Text>
        <TextField
          label="Title"
          required
          value={title}
          onChangeText={setTitle}
          placeholder="Example: Device data not syncing"
          maxLength={200}
          error={touched && !titleOk ? `Use at least ${TITLE_MIN} characters` : undefined}
        />
        <TextField
          label="Details"
          required
          multiline
          value={description}
          onChangeText={setDescription}
          placeholder="What happened, which vehicles or users it affects, and anything you've tried."
          counter={descriptionOk ? `${descriptionLength} characters` : `${descriptionLength}/${DESCRIPTION_MIN} characters minimum`}
          error={touched && !descriptionOk ? `Add at least ${DESCRIPTION_MIN} characters` : undefined}
        />
        <Text style={[styles.label, {color: ui.text}]}>Priority</Text>
        <SegmentedControl
          value={priority}
          onChange={setPriority}
          options={COMPLAINT_PRIORITIES.map(item => ({value: item, label: titleCase(item)}))}
        />
        <Text style={[styles.hint, {color: ui.muted}]}>{COMPLAINT_PRIORITY_HINT[priority]}.</Text>
        <AttachmentPicker kind="complaint_attachment" value={attachment} onChange={setAttachment} onBusyChange={setUploading} />
        <Button title="Submit request" icon="send" onPress={submit} loading={submitting} disabled={uploading} />
        <Button title="Cancel" variant="ghost" onPress={nav.goBack} disabled={submitting} style={styles.cancel} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: 32},
  intro: {fontSize: 14, lineHeight: 20, marginBottom: spacing.lg},
  label: {fontSize: 13, fontWeight: '600', marginBottom: 7},
  hint: {fontSize: 12, marginTop: 6, marginBottom: spacing.lg},
  cancel: {marginTop: spacing.sm},
});

export default NewQueryScreen;
