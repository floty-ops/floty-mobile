import React, {useEffect, useState} from 'react';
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
  SelectField,
  radius,
  spacing,
  useToast,
  useUi,
} from '../../components/ui';
import {AttachmentLink} from '../../components/files/Attachments';
import {usePermissions} from '../../contexts/AccessContext';
import {usePolling, useResource} from '../../hooks/useData';
import incidentService, {IncidentStatus} from '../../services/incident.service';
import userService, {DirectoryUser} from '../../services/user.service';
import {errorMessage} from '../../services/api.service';
import {useNavigation} from '../../navigation/NavigationContext';
import {formatDateTime, titleCase} from '../../utils/format';
import {INCIDENT_SEVERITY_TONE, INCIDENT_STATUSES, INCIDENT_STATUS_TONE, incidentVehicleLabel} from './incidentMeta';

const AUTO_REFRESH_MS = 7000;

/** Mirrors floty-frontend-new/components/incidents/incident-detail-view.tsx. */
const IncidentDetailScreen: React.FC<{id: number}> = ({id}) => {
  const ui = useUi();
  const toast = useToast();
  const nav = useNavigation();
  const {allows} = usePermissions();
  const canSetStatus = allows('incident:resolve');
  const canAssign = allows('incident:assign');
  const isStaff = canSetStatus || canAssign;

  const resource = useResource(() => incidentService.getIncidentById(id), [id]);
  const incident = resource.data;
  usePolling(resource.silentRefresh, AUTO_REFRESH_MS, !!incident);

  const [staff, setStaff] = useState<DirectoryUser[]>([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!canAssign) return;
    userService
      .listUsers({page: 1, limit: 200})
      .then(res => setStaff((res.data || []).filter(person => person.role !== 'driver')))
      .catch(() => setStaff([]));
  }, [canAssign]);

  const canAddUpdate = incident ? allows('incident:add_update') && (isStaff || incident.status === 'open') : false;

  const updateStatus = async (status: IncidentStatus | null) => {
    if (!status || !incident || status === incident.status) return;
    setUpdating(true);
    try {
      resource.setData(await incidentService.updateIncident({id, status}));
      toast.success('Incident status updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to update status'));
    } finally {
      setUpdating(false);
    }
  };

  const assignTo = async (assignedToId: number | null) => {
    if (!assignedToId || assignedToId === incident?.assignedTo?.id) return;
    setUpdating(true);
    try {
      resource.setData(await incidentService.assignIncident(id, assignedToId));
      toast.success('Incident assigned');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to assign incident'));
    } finally {
      setUpdating(false);
    }
  };

  const submitNote = async () => {
    if (!note.trim()) {
      toast.error('Write an update first');
      return;
    }
    setSaving(true);
    try {
      resource.setData(await incidentService.addUpdate(id, note.trim()));
      setNote('');
      toast.success('Update added');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to add update'));
    } finally {
      setSaving(false);
    }
  };

  if (resource.loading && !incident) return <LoadingView message="Loading incident…" />;
  if (!incident) {
    if (resource.error && !/not found/i.test(resource.error)) return <ErrorState message={resource.error} onRetry={resource.reload} />;
    return (
      <EmptyState
        icon="warning-outline"
        title="Incident not found"
        description="It may have been archived or you may not have access to it."
        action={<Button title="Back to incidents" variant="outline" size="sm" onPress={nav.goBack} />}
      />
    );
  }

  const updates = incident.updates || [];

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{backgroundColor: ui.colors.background}}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={resource.refreshing} onRefresh={resource.refresh} tintColor={ui.primary} colors={[ui.primary]} />}>
        <Text style={[styles.reference, {color: ui.muted}]}>
          {incident.incidentID} · Reported {formatDateTime(incident.dateTime)}
        </Text>
        <Text style={[styles.title, {color: ui.text}]} selectable>
          {incident.title}
        </Text>
        <View style={styles.pills}>
          <Pill label={titleCase(incident.status)} tone={INCIDENT_STATUS_TONE[incident.status]} dot />
          <Pill label={titleCase(incident.severity)} tone={INCIDENT_SEVERITY_TONE[incident.severity]} dot />
          <Pill label={titleCase(incident.incidentType)} />
        </View>

        <SectionTitle title="Incident report" subtitle="Details submitted when this incident was logged." />
        <Card>
          <Text style={[styles.label, {color: ui.muted}]}>Description</Text>
          <Text style={[styles.body, {color: ui.text}]} selectable>
            {incident.description || 'No description provided.'}
          </Text>
          {!!incident.actionTaken && (
            <>
              <Text style={[styles.label, styles.spaced, {color: ui.muted}]}>Immediate action taken</Text>
              <Text style={[styles.body, {color: ui.text}]} selectable>
                {incident.actionTaken}
              </Text>
            </>
          )}
          {!!incident.attachments?.length && (
            <>
              <Text style={[styles.label, styles.spaced, {color: ui.muted}]}>Attachments</Text>
              {incident.attachments.map((attachment, index) => (
                <AttachmentLink
                  key={attachment.fileId || String(index)}
                  attachment={{originalName: attachment.originalName, size: attachment.size, url: attachment.url || attachment.dataUrl}}
                />
              ))}
            </>
          )}
        </Card>

        <SectionTitle title="Summary" />
        <Card>
          <InfoRow label="Location" icon="location-outline" value={incident.location} />
          <InfoRow label="Vehicle" icon="car-outline" value={incidentVehicleLabel(incident.vehicle)} />
          <InfoRow label="Reported by" icon="person-outline" value={incident.associatedTo?.name || 'Unknown'} />
          <InfoRow label="Assigned to" icon="person-circle-outline" value={incident.assignedTo?.name || 'Unassigned'} last />
        </Card>

        {isStaff && (
          <>
            <SectionTitle title="Workflow" />
            <Card>
              {canSetStatus && (
                <SelectField
                  label="Status"
                  value={incident.status}
                  disabled={updating}
                  options={INCIDENT_STATUSES.map(status => ({value: status, label: titleCase(status)}))}
                  onChange={next => updateStatus(next as IncidentStatus | null)}
                />
              )}
              {canAssign && (
                <SelectField
                  label="Assigned to"
                  value={incident.assignedTo?.id ?? null}
                  placeholder="Select staff member"
                  searchable
                  disabled={updating}
                  options={staff.map(person => ({value: person.id, label: person.name, description: person.email}))}
                  onChange={next => assignTo(next as number | null)}
                />
              )}
            </Card>
          </>
        )}

        <SectionTitle title="Timeline" subtitle="Updates from drivers and fleet operations." />
        <Card>
          {updates.length === 0 ? (
            <Text style={[styles.empty, {color: ui.muted}]}>No updates yet.</Text>
          ) : (
            updates.map(entry => (
              <View key={entry.id} style={styles.update}>
                <Avatar name={entry.author?.name || 'System'} size={30} />
                <View style={{flex: 1}}>
                  <Text style={{color: ui.text, fontWeight: '700'}}>{entry.author?.name || 'System'}</Text>
                  <Text style={[styles.time, {color: ui.muted}]}>{formatDateTime(entry.createdAt)}</Text>
                  <Text style={[styles.body, {color: ui.text, marginTop: 4}]} selectable>
                    {entry.message}
                  </Text>
                </View>
              </View>
            ))
          )}
        </Card>

        {canAddUpdate && (
          <>
            <SectionTitle title="Add update" subtitle="Post new information or follow-up details." />
            <Card>
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                placeholder="Write an update…"
                placeholderTextColor={ui.muted}
                accessibilityLabel="Update"
                textAlignVertical="top"
                style={[styles.noteInput, {color: ui.text, borderColor: ui.hairline}]}
              />
              <Button title={saving ? 'Posting…' : 'Post update'} icon="send" onPress={submitNote} loading={saving} disabled={!note.trim()} />
            </Card>
          </>
        )}
        {!canAddUpdate && !isStaff && incident.status !== 'open' && (
          <View style={styles.lockedNote}>
            <Ionicons name="lock-closed-outline" size={14} color={ui.muted} />
            <Text style={{color: ui.muted, fontSize: 12, flex: 1}}>Updates can be added while the incident is open.</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: 32},
  reference: {fontSize: 12, fontWeight: '600'},
  title: {fontSize: 22, fontWeight: '800', marginTop: 4, lineHeight: 28},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm},
  label: {fontSize: 12, fontWeight: '600'},
  spaced: {marginTop: spacing.md},
  body: {fontSize: 14, lineHeight: 21, marginTop: 4},
  empty: {textAlign: 'center', paddingVertical: spacing.lg},
  update: {flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm},
  time: {fontSize: 11, marginTop: 1},
  noteInput: {borderWidth: 1, borderRadius: radius.md, minHeight: 96, padding: spacing.md, fontSize: 15, marginBottom: spacing.md},
  lockedNote: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: spacing.sm},
});

export default IncidentDetailScreen;
