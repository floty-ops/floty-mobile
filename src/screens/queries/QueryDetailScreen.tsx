import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InfoRow,
  LoadingView,
  Pill,
  SectionTitle,
  SegmentedControl,
  SelectSheet,
  confirm,
  radius,
  spacing,
  useToast,
  useUi,
} from '../../components/ui';
import {AttachmentLink, AttachmentPicker} from '../../components/files/Attachments';
import {useAuth} from '../../contexts/AuthContext';
import {Allow, usePermissions} from '../../contexts/AccessContext';
import {isPlatformStaffUser} from '../../access/platform';
import {usePolling, useResource} from '../../hooks/useData';
import complaintService, {
  Complaint,
  ComplaintCommentType,
  ComplaintPriority,
  ComplaintStatus,
} from '../../services/complaint.service';
import type {FileAttachment} from '../../services/files.service';
import {errorMessage} from '../../services/api.service';
import {useNavigation} from '../../navigation/NavigationContext';
import {formatDateTime, formatRelative, titleCase} from '../../utils/format';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_PRIORITY_HINT,
  COMPLAINT_STATUSES,
  COMPLAINT_STATUS_HINT,
  COMPLAINT_STATUS_LABEL,
  MESSAGE_TYPES,
  PRIORITY_TONE,
  STATUS_TONE,
  activityText,
  routedToLabel,
  senderTeam,
} from './complaintMeta';

const AUTO_REFRESH_MS = 7000;

type Pending = {kind: 'escalate'} | {kind: 'status'; status: ComplaintStatus};

const QueryDetailScreen: React.FC<{id: number}> = ({id}) => {
  const ui = useUi();
  const toast = useToast();
  const nav = useNavigation();
  const {user} = useAuth();
  const {allows} = usePermissions();
  const isStaff = isPlatformStaffUser(user);
  const canSetAnyStatus = allows('complaint:set_any_status');
  const canCloseOrReopen = canSetAnyStatus || allows('complaint:close_reopen');
  const canUpdatePriority = allows('complaint:update_priority');

  const resource = useResource(() => complaintService.getComplaint(id), [id]);
  const complaint = resource.data;
  usePolling(resource.silentRefresh, AUTO_REFRESH_MS, !!complaint);

  const [comment, setComment] = useState('');
  const [commentType, setCommentType] = useState<ComplaintCommentType>(isStaff ? 'admin_reply' : 'client_comment');
  const [commentAttachment, setCommentAttachment] = useState<FileAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusSheet, setStatusSheet] = useState(false);

  const apply = (next: Complaint) => resource.setData(next);

  const runPending = async (pending: Pending) => {
    if (!complaint) return;
    const copy =
      pending.kind === 'escalate'
        ? {
            title: 'Escalate to Floty Support?',
            message: "Floty Support will be able to see this request and its full conversation. This can't be undone.",
            action: 'Escalate',
            destructive: true,
          }
        : pending.status === 'closed'
        ? {title: 'Close this request?', message: 'It will be marked as closed. You can reopen it later if needed.', action: 'Close request', destructive: true}
        : pending.status === 'open' && complaint.status === 'closed'
        ? {title: 'Reopen this request?', message: 'It will move back to Open so it can be worked on again.', action: 'Reopen', destructive: false}
        : {
            title: `Change status to ${COMPLAINT_STATUS_LABEL[pending.status]}?`,
            message: 'Everyone following this request will see the new status in its timeline.',
            action: 'Change status',
            destructive: false,
          };
    const ok = await confirm({title: copy.title, message: copy.message, confirmLabel: copy.action, destructive: copy.destructive});
    if (!ok) return;
    setBusy(true);
    try {
      if (pending.kind === 'escalate') {
        apply(await complaintService.escalate(id));
        toast.success('Escalated to Floty Support');
      } else {
        apply(await complaintService.updateStatus(id, pending.status));
        toast.success('Request status updated');
      }
    } catch (err) {
      toast.error(errorMessage(err, pending.kind === 'escalate' ? 'Could not escalate this request' : 'Failed to update status'));
    } finally {
      setBusy(false);
    }
  };

  const updatePriority = async (priority: ComplaintPriority) => {
    if (!complaint || priority === complaint.priority) return;
    setBusy(true);
    try {
      apply(await complaintService.updatePriority(id, priority));
      toast.success('Request priority updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to update priority'));
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async () => {
    if (!comment.trim()) {
      toast.error('Write a message first');
      return;
    }
    setSending(true);
    try {
      apply(await complaintService.addComment(id, comment.trim(), commentType, isStaff ? commentAttachment?.fileId : undefined));
      setComment('');
      setCommentAttachment(null);
      toast.success(commentType === 'internal_note' ? 'Internal note added' : 'Reply sent');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send your message'));
    } finally {
      setSending(false);
    }
  };

  if (resource.loading && !complaint) return <LoadingView message="Loading request…" />;
  if (!complaint) {
    if (resource.error && !/not found/i.test(resource.error)) return <ErrorState message={resource.error} onRetry={resource.reload} />;
    return (
      <EmptyState
        icon="ticket-outline"
        tone="warning"
        title="Request not found"
        description="It may have been removed, or you may not have access to it."
        action={<Button title="Back to requests" variant="outline" size="sm" onPress={nav.goBack} />}
      />
    );
  }

  const comments = complaint.comments || [];
  const messageCount = comments.filter(entry => MESSAGE_TYPES.includes(entry.type)).length;
  const handler = !isStaff && routedToLabel(complaint.routedToRoleKey) ? (complaint.escalatedToFloty ? 'Floty Support' : routedToLabel(complaint.routedToRoleKey)) : null;
  const internal = commentType === 'internal_note';

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{backgroundColor: ui.colors.background}}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={resource.refreshing} onRefresh={resource.refresh} tintColor={ui.primary} colors={[ui.primary]} />}>
        <Text style={[styles.reference, {color: ui.muted}]}>
          {complaint.reference} · Raised {formatDateTime(complaint.createdAt)}
        </Text>
        <Text style={[styles.title, {color: ui.text}]} selectable>
          {complaint.title}
        </Text>
        <View style={styles.pills}>
          <Pill label={COMPLAINT_STATUS_LABEL[complaint.status]} tone={STATUS_TONE[complaint.status]} dot />
          <Pill label={titleCase(complaint.priority)} tone={PRIORITY_TONE[complaint.priority]} />
          {complaint.escalatedToFloty && <Pill label="Escalated to Floty Support" icon="arrow-up" />}
        </View>
        <Text style={[styles.hint, {color: ui.muted}]}>{COMPLAINT_STATUS_HINT[complaint.status]}.</Text>

        <Card>
          <Text style={[styles.cardTitle, {color: ui.text}]}>Details</Text>
          <Text style={[styles.body, {color: ui.text}]} selectable>
            {complaint.description}
          </Text>
          {!!complaint.attachments?.length && (
            <View style={styles.attachments}>
              <Text style={[styles.smallLabel, {color: ui.muted}]}>Attachments</Text>
              {complaint.attachments.map(attachment => (
                <AttachmentLink key={attachment.fileId} attachment={attachment} />
              ))}
            </View>
          )}
        </Card>

        <SectionTitle title={`Conversation${messageCount ? ` (${messageCount})` : ''}`} subtitle="Replies and every change to this request, oldest first." />
        <Card>
          {comments.length === 0 && <Text style={[styles.emptyThread, {color: ui.muted}]}>No messages yet.</Text>}
          {comments.map(entry => {
            const time = formatDateTime(entry.createdAt);
            if (!MESSAGE_TYPES.includes(entry.type)) {
              return (
                <View key={entry.id} style={styles.activity}>
                  <View style={[styles.activityDot, {backgroundColor: ui.muted}]} />
                  <Text style={[styles.activityText, {color: ui.muted}]}>
                    {activityText(entry, user?.id)} · {time}
                  </Text>
                </View>
              );
            }
            const mine = String(entry.author?.id) === String(user?.id);
            const isInternal = entry.type === 'internal_note';
            return (
              <View key={entry.id} style={styles.message}>
                <Avatar name={entry.author?.name} size={32} tone={entry.type === 'client_comment' ? 'neutral' : 'primary'} />
                <View
                  style={[
                    styles.bubble,
                    {borderColor: ui.hairline, backgroundColor: ui.surface},
                    mine && {borderColor: `${ui.primary}33`, backgroundColor: `${ui.primary}0A`},
                    isInternal && {borderColor: '#f59e0b55', backgroundColor: '#f59e0b10'},
                  ]}>
                  <Text style={{color: ui.text, fontSize: 13}}>
                    <Text style={{fontWeight: '700'}}>{mine ? 'You' : entry.author?.name || 'Unknown user'}</Text>
                    <Text style={{color: ui.muted}}> · {senderTeam(entry, complaint.client?.name)}</Text>
                  </Text>
                  <Text style={[styles.time, {color: ui.muted}]}>{time}</Text>
                  {isInternal && (
                    <View style={styles.internal}>
                      <Ionicons name="lock-closed" size={11} color="#b45309" />
                      <Text style={styles.internalText}>Internal note · only visible to Floty staff</Text>
                    </View>
                  )}
                  <Text style={[styles.messageText, {color: ui.text}]} selectable>
                    {entry.message}
                  </Text>
                  {entry.attachments?.map(attachment => <AttachmentLink key={attachment.fileId} attachment={attachment} />)}
                </View>
              </View>
            );
          })}

          <Allow permission="complaint:comment">
            <View style={[styles.composer, {borderTopColor: ui.hairline}]}>
              {isStaff && (
                <SegmentedControl
                  value={commentType}
                  onChange={setCommentType}
                  options={[
                    {value: 'admin_reply', label: 'Reply to client', icon: 'chatbubble-outline'},
                    {value: 'internal_note', label: 'Internal note', icon: 'lock-closed-outline'},
                  ]}
                />
              )}
              <TextInput
                value={comment}
                onChangeText={setComment}
                multiline
                placeholder={isStaff ? (internal ? 'Write a note for Floty staff…' : 'Write a reply to the client…') : 'Add more context or reply to the support team…'}
                placeholderTextColor={ui.muted}
                accessibilityLabel={internal ? 'Internal note' : 'Reply'}
                style={[styles.composerInput, {color: ui.text, borderColor: ui.hairline, backgroundColor: ui.surface}]}
                textAlignVertical="top"
              />
              {isStaff && (
                <AttachmentPicker kind="complaint_attachment" ownerId={complaint.id} value={commentAttachment} onChange={setCommentAttachment} onBusyChange={setUploading} />
              )}
              <Button
                title={internal ? 'Add note' : 'Send reply'}
                icon={internal ? 'lock-closed' : 'send'}
                onPress={submitComment}
                loading={sending}
                disabled={uploading || !comment.trim()}
              />
            </View>
          </Allow>
        </Card>

        <SectionTitle title="About this request" />
        <Card>
          <InfoRow label="Reference" value={complaint.reference} />
          <InfoRow label="Client" value={complaint.client?.name || 'Current client'} />
          <InfoRow label="Raised by" value={complaint.createdBy?.name || 'Unknown'} />
          {!!handler && <InfoRow label="Handled by" value={handler} />}
          {!!complaint.assignedTo?.name && <InfoRow label="Assigned to" value={complaint.assignedTo.name} />}
          <InfoRow label="Raised" value={formatDateTime(complaint.createdAt)} />
          <InfoRow label="Last update" value={formatRelative(complaint.updatedAt || complaint.createdAt)} last />
        </Card>

        {(canCloseOrReopen || canUpdatePriority) && (
          <>
            <SectionTitle title="Workflow" subtitle="Changes show up in the conversation for everyone." />
            <Card>
              {canCloseOrReopen && (
                <View style={styles.workflowBlock}>
                  <Text style={[styles.smallLabel, {color: ui.muted}]}>Status</Text>
                  {canSetAnyStatus ? (
                    <Button
                      title={COMPLAINT_STATUS_LABEL[complaint.status]}
                      icon="swap-vertical"
                      variant="outline"
                      disabled={busy}
                      onPress={() => setStatusSheet(true)}
                    />
                  ) : (
                    <Button
                      title={complaint.status === 'closed' ? 'Reopen request' : 'Close request'}
                      variant="outline"
                      disabled={busy}
                      onPress={() => runPending({kind: 'status', status: complaint.status === 'closed' ? 'open' : 'closed'})}
                    />
                  )}
                </View>
              )}
              {canUpdatePriority && (
                <View style={styles.workflowBlock}>
                  <Text style={[styles.smallLabel, {color: ui.muted}]}>Priority</Text>
                  <SegmentedControl
                    value={complaint.priority}
                    onChange={updatePriority}
                    disabled={busy}
                    options={COMPLAINT_PRIORITIES.map(item => ({value: item, label: titleCase(item)}))}
                  />
                  <Text style={[styles.hint, {color: ui.muted}]}>{COMPLAINT_PRIORITY_HINT[complaint.priority]}.</Text>
                </View>
              )}
            </Card>
          </>
        )}

        {!isStaff && !complaint.escalatedToFloty && (
          <Allow permission="complaint:escalate">
            <Button title="Escalate to Floty Support" icon="arrow-up-circle-outline" variant="outline" disabled={busy} onPress={() => runPending({kind: 'escalate'})} />
          </Allow>
        )}
      </ScrollView>

      <SelectSheet
        visible={statusSheet}
        title="Status"
        value={complaint.status}
        options={COMPLAINT_STATUSES.map(status => ({value: status, label: COMPLAINT_STATUS_LABEL[status], description: COMPLAINT_STATUS_HINT[status]}))}
        onClose={() => setStatusSheet(false)}
        onSelect={next => {
          setStatusSheet(false);
          if (next && next !== complaint.status) runPending({kind: 'status', status: next});
        }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: 32},
  reference: {fontSize: 12, fontWeight: '600'},
  title: {fontSize: 22, fontWeight: '800', marginTop: 4, lineHeight: 28},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm},
  hint: {fontSize: 12, marginTop: 6, marginBottom: spacing.md},
  cardTitle: {fontSize: 15, fontWeight: '700', marginBottom: spacing.sm},
  body: {fontSize: 14, lineHeight: 22},
  attachments: {marginTop: spacing.md},
  smallLabel: {fontSize: 12, fontWeight: '600', marginBottom: 6},
  emptyThread: {textAlign: 'center', paddingVertical: spacing.lg},
  activity: {flexDirection: 'row', gap: spacing.sm, paddingVertical: 6, paddingLeft: 4},
  activityDot: {width: 6, height: 6, borderRadius: 3, marginTop: 6, opacity: 0.6},
  activityText: {flex: 1, fontSize: 12, lineHeight: 17},
  message: {flexDirection: 'row', gap: spacing.sm, paddingVertical: 6},
  bubble: {flex: 1, borderWidth: 1, borderRadius: radius.md, padding: spacing.md},
  time: {fontSize: 11, marginTop: 2},
  internal: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4},
  internalText: {fontSize: 11, color: '#b45309', fontWeight: '600'},
  messageText: {fontSize: 14, lineHeight: 21, marginTop: 6},
  composer: {borderTopWidth: StyleSheet.hairlineWidth, marginTop: spacing.md, paddingTop: spacing.md, gap: spacing.md},
  composerInput: {borderWidth: 1, borderRadius: radius.md, minHeight: 96, padding: spacing.md, fontSize: 15},
  workflowBlock: {marginBottom: spacing.md},
});

export default QueryDetailScreen;
