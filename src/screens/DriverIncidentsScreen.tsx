import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTheme} from '../contexts/ThemeContext';
import {useAuth} from '../contexts/AuthContext';
import incidentService, {
  Incident,
  IncidentImageAsset,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
} from '../services/incident.service';
import driverService, {DriverLiveVehicle} from '../services/driver.service';
import {AttachmentLink} from '../components/files/Attachments';
import {SearchInput, TextField, useUi} from '../components/ui';

type ViewMode = 'list' | 'form' | 'detail';

const incidentTypeOptions: {value: IncidentType; label: string; icon: string}[] = [
  {value: 'accident', label: 'Accident', icon: 'car-sport-outline'},
  {value: 'breakdown', label: 'Breakdown', icon: 'build-outline'},
  {value: 'maintenance', label: 'Maintenance', icon: 'construct-outline'},
  {value: 'violation', label: 'Violation', icon: 'shield-outline'},
  {value: 'other', label: 'Other', icon: 'alert-circle-outline'},
];

const severityOptions: {value: IncidentSeverity; label: string}[] = [
  {value: 'low', label: 'Low'},
  {value: 'medium', label: 'Medium'},
  {value: 'high', label: 'High'},
  {value: 'critical', label: 'Critical'},
];

const statusMeta: Record<IncidentStatus, {label: string; color: string; icon: string}> = {
  open: {label: 'Open', color: '#d97706', icon: 'time-outline'},
  investigating: {label: 'Investigating', color: '#2563eb', icon: 'search-outline'},
  resolved: {label: 'Resolved', color: '#16a34a', icon: 'checkmark-circle'},
  closed: {label: 'Closed', color: '#64748b', icon: 'lock-closed-outline'},
};

const severityColor = (severity: IncidentSeverity) => {
  if (severity === 'critical') return '#dc2626';
  if (severity === 'high') return '#ea580c';
  if (severity === 'medium') return '#d97706';
  return '#16a34a';
};

const incidentTypeIcon = (type: IncidentType) =>
  incidentTypeOptions.find(option => option.value === type)?.icon || 'alert-circle-outline';

const incidentTypeLabel = (type: IncidentType) =>
  incidentTypeOptions.find(option => option.value === type)?.label || type;

const severityLabel = (severity: IncidentSeverity) =>
  severityOptions.find(option => option.value === severity)?.label || severity;

type PickerMode = 'type' | 'severity' | 'vehicle' | null;

interface DriverIncidentsScreenProps {
  /** Open straight into the new-report form (used by fleet staff's "Report incident" action). */
  startInForm?: boolean;
  /** Called instead of returning to the list when a form opened via startInForm finishes. */
  onClose?: (created?: Incident) => void;
}

const DriverIncidentsScreen: React.FC<DriverIncidentsScreenProps> = ({startInForm = false, onClose}) => {
  const {colors} = useTheme();
  const ui = useUi();
  const {user} = useAuth();

  const [view, setView] = useState<ViewMode>(startInForm ? 'form' : 'list');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');
  const [search, setSearch] = useState('');

  const [vehicles, setVehicles] = useState<DriverLiveVehicle[]>([]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailIncident, setDetailIncident] = useState<Incident | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<IncidentType | ''>('');
  const [severity, setSeverity] = useState<IncidentSeverity>('low');
  const [location, setLocation] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [vehicleId, setVehicleId] = useState<number | undefined>(undefined);
  const [attachmentAsset, setAttachmentAsset] = useState<IncidentImageAsset>();
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{title?: string; type?: string; location?: string}>({});
  const [picker, setPicker] = useState<PickerMode>(null);

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setListError('');
    try {
      const res = await incidentService.listIncidents({pageNo: 1, rowsPerPage: 100});
      setIncidents(res.incidents);
    } catch (e: any) {
      setListError(e?.message || 'Unable to load incident reports.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    driverService
      .getAssignedVehicles(user.clientId)
      .then(setVehicles)
      .catch(() => {
        // The vehicle picker is a convenience; the report still works without it.
      });
  }, [user]);

  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return incidents;
    return incidents.filter(item =>
      [item.incidentID, item.title, item.location, item.status, incidentTypeLabel(item.incidentType)].some(value =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [incidents, search]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setType('');
    setSeverity('low');
    setLocation('');
    setActionTaken('');
    setVehicleId(undefined);
    setAttachmentAsset(undefined);
    setFormErrors({});
  };

  const openNewReportForm = () => {
    resetForm();
    setView('form');
  };

  const openIncident = async (id: number) => {
    setView('detail');
    setSelectedId(id);
    setDetailIncident(null);
    setDetailError('');
    setNoteText('');
    setDetailLoading(true);
    try {
      const full = await incidentService.getIncidentById(id);
      setDetailIncident(full);
    } catch (e: any) {
      setDetailError(e?.message || 'Unable to load incident details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const backToList = () => {
    setView('list');
    setSelectedId(null);
    setDetailIncident(null);
  };

  const startEdit = () => {
    if (!detailIncident) return;
    setEditingId(detailIncident.id);
    setTitle(detailIncident.title || '');
    setDescription(detailIncident.description || '');
    setType(detailIncident.incidentType);
    setSeverity(detailIncident.severity);
    setLocation(detailIncident.location);
    setActionTaken(detailIncident.actionTaken || '');
    setVehicleId(detailIncident.vehicle?.id);
    setAttachmentAsset(undefined);
    setView('form');
  };

  const selectAttachment = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow photo access to attach incident evidence.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.8,
    });
    const asset = !result.canceled ? result.assets[0] : undefined;
    if (asset?.uri) {
      setAttachmentAsset({
        uri: asset.uri,
        name: asset.fileName || `incident-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  const submit = async () => {
    const errors = {
      title: title.trim() ? undefined : 'Give the report a short summary.',
      type: type ? undefined : 'Select the type of incident.',
      location: location.trim() ? undefined : 'Enter where the incident occurred.',
    };
    setFormErrors(errors);
    if (errors.title || errors.location || !type) return;

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await incidentService.updateIncident({
          id: editingId,
          title: title.trim(),
          description: description.trim() || undefined,
          incidentType: type,
          severity,
          location: location.trim(),
          vehicleId,
          actionTaken: actionTaken.trim() || undefined,
        });
        setIncidents(prev => prev.map(item => (item.id === updated.id ? updated : item)));
        setDetailIncident(updated);
        resetForm();
        setView('detail');
        Alert.alert('Report updated', 'Your changes have been saved.');
      } else {
        const created = await incidentService.createIncident(
          {
            title: title.trim(),
            description: description.trim() || undefined,
            incidentType: type,
            severity,
            dateTime: new Date().toISOString(),
            location: location.trim(),
            vehicleId,
            actionTaken: actionTaken.trim() || undefined,
          },
          attachmentAsset,
        );
        resetForm();
        Alert.alert('Incident reported', `Report ${created.incidentID} was submitted to the fleet team.`);
        if (onClose) return onClose(created);
        setView('list');
        setIncidents(prev => [created, ...prev]);
      }
    } catch (e: any) {
      Alert.alert('Submission failed', e?.message || 'Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitNote = async () => {
    if (!noteText.trim() || !detailIncident) return;
    setNoteSubmitting(true);
    try {
      const updated = await incidentService.addUpdate(detailIncident.id, noteText.trim());
      setDetailIncident(updated);
      setNoteText('');
    } catch (e: any) {
      Alert.alert('Could not add note', e?.message || 'Please try again.');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const FieldLabel = ({children, required}: {children: React.ReactNode; required?: boolean}) => (
    <Text style={[styles.label, {color: colors.foreground}]}>
      {children}
      {required && <Text style={styles.required}> *</Text>}
    </Text>
  );

  const SelectField = ({
    value,
    placeholder,
    icon,
    onPress,
  }: {
    value: string;
    placeholder: string;
    icon: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[styles.input, styles.select, {backgroundColor: colors.card, borderColor: colors.border}]}
      onPress={onPress}>
      <View style={styles.inputValue}>
        <Ionicons name={icon} size={19} color={colors.mutedForeground} />
        <Text style={{color: value ? colors.foreground : colors.mutedForeground}}>{value || placeholder}</Text>
      </View>
      <Ionicons name="chevron-down" size={19} color={colors.mutedForeground} />
    </TouchableOpacity>
  );

  function StatusBadge({status}: {status: IncidentStatus}) {
    const meta = statusMeta[status];
    return (
      <View style={[styles.statusBadge, {backgroundColor: meta.color + '18'}]}>
        <Ionicons name={meta.icon} size={13} color={meta.color} />
        <Text style={[styles.statusText, {color: meta.color}]}>{meta.label}</Text>
      </View>
    );
  }

  function DetailItem({
    icon,
    label,
    value,
    valueColor,
    last,
  }: {
    icon: string;
    label: string;
    value: string;
    valueColor?: string;
    last?: boolean;
  }) {
    return (
      <View style={[styles.detailItem, !last && {borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth}]}>
        <View style={[styles.detailFieldIcon, {backgroundColor: colors.primary + '12'}]}>
          <Ionicons name={icon} size={19} color={colors.primary} />
        </View>
        <View style={styles.flexOne}>
          <Text style={[styles.detailItemLabel, {color: colors.mutedForeground}]}>{label}</Text>
          <Text style={[styles.detailItemValue, {color: valueColor || colors.foreground}]}>{value}</Text>
        </View>
      </View>
    );
  }

  function OptionModal({mode, onClose, onSelect}: {mode: PickerMode; onClose: () => void; onSelect: (value: string) => void}) {
    const options =
      mode === 'type'
        ? incidentTypeOptions.map(option => ({value: option.value, label: option.label}))
        : mode === 'severity'
        ? severityOptions.map(option => ({value: option.value, label: option.label}))
        : [
            {value: '', label: 'No vehicle'},
            ...vehicles.map(v => ({value: v.id, label: v.licensePlate || `Vehicle ${v.id}`})),
          ];
    return (
      <Modal transparent visible={mode !== null} animationType="fade" onRequestClose={onClose}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
          <View style={[styles.optionSheet, {backgroundColor: colors.card}]}>
            <Text style={[styles.optionTitle, {color: colors.foreground}]}>
              {mode === 'type' ? 'Select incident type' : mode === 'severity' ? 'Select severity' : 'Select vehicle'}
            </Text>
            <ScrollView style={styles.optionScroll}>
              {options.map(option => (
                <TouchableOpacity
                  key={String(option.value)}
                  style={[styles.option, {borderBottomColor: colors.border}]}
                  onPress={() => onSelect(String(option.value))}>
                  <Text style={{color: colors.foreground, fontSize: 16}}>{option.label}</Text>
                  {mode === 'severity' && (
                    <View style={[styles.colorDot, {backgroundColor: severityColor(option.value as IncidentSeverity)}]} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  }

  // --- Detail view -------------------------------------------------------
  if (view === 'detail') {
    return (
      <ScrollView
        style={[styles.container, {backgroundColor: colors.background}]}
        contentContainerStyle={styles.detailContent}
        keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backRow} onPress={backToList}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
          <Text style={[styles.backText, {color: colors.foreground}]}>Incident reports</Text>
        </TouchableOpacity>

        {detailLoading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{color: colors.mutedForeground}}>Loading incident...</Text>
          </View>
        )}

        {!detailLoading && !!detailError && (
          <View style={styles.error}>
            <Ionicons name="alert-circle" size={20} color="#dc2626" />
            <Text style={styles.errorText}>{detailError}</Text>
            <TouchableOpacity onPress={() => selectedId && openIncident(selectedId)}>
              <Text style={styles.retry}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {!detailLoading && !detailError && detailIncident && (
          <>
            <View style={[styles.detailHero, {backgroundColor: colors.card, borderColor: colors.border}]}>
              <View style={[styles.detailHeroIcon, {backgroundColor: severityColor(detailIncident.severity) + '18'}]}>
                <Ionicons name={incidentTypeIcon(detailIncident.incidentType)} size={30} color={severityColor(detailIncident.severity)} />
              </View>
              <View style={styles.flexOne}>
                <Text style={[styles.detailId, {color: colors.foreground}]}>{detailIncident.incidentID}</Text>
                <Text style={[styles.detailType, {color: colors.mutedForeground}]} numberOfLines={2}>
                  {detailIncident.title}
                </Text>
              </View>
              <StatusBadge status={detailIncident.status} />
            </View>

            <Text style={[styles.sectionTitle, styles.detailSectionTitle, {color: colors.foreground}]}>Incident information</Text>
            <View style={[styles.informationCard, {backgroundColor: colors.card, borderColor: colors.border}]}>
              <DetailItem
                icon="pricetag-outline"
                label="Type"
                value={incidentTypeLabel(detailIncident.incidentType)}
              />
              <DetailItem
                icon="speedometer-outline"
                label="Severity"
                value={severityLabel(detailIncident.severity)}
                valueColor={severityColor(detailIncident.severity)}
              />
              <DetailItem icon="calendar-outline" label="Date" value={new Date(detailIncident.dateTime).toLocaleDateString()} />
              <DetailItem icon="time-outline" label="Time" value={new Date(detailIncident.dateTime).toLocaleTimeString()} />
              <DetailItem icon="location-outline" label="Location" value={detailIncident.location} />
              {!!detailIncident.vehicle && (
                <DetailItem
                  icon="car-outline"
                  label="Vehicle"
                  value={detailIncident.vehicle.licensePlate || detailIncident.vehicle.name || `Vehicle ${detailIncident.vehicle.id}`}
                />
              )}
              {!!detailIncident.description && (
                <DetailItem icon="document-text-outline" label="Description" value={detailIncident.description} />
              )}
              <DetailItem
                icon="construct-outline"
                label="Action taken"
                value={detailIncident.actionTaken || 'No action recorded'}
                last={!detailIncident.attachments?.length}
              />
              {!!detailIncident.attachments?.length && (
                <View style={styles.attachmentSection}>
                  <View style={styles.detailItemHeading}>
                    <View style={[styles.detailFieldIcon, {backgroundColor: colors.primary + '12'}]}>
                      <Ionicons name="attach-outline" size={19} color={colors.primary} />
                    </View>
                    <Text style={[styles.detailItemLabel, {color: colors.mutedForeground}]}>Attachment</Text>
                  </View>
                  {detailIncident.attachments[0].mimeType?.startsWith('image/') && (detailIncident.attachments[0].url || detailIncident.attachments[0].dataUrl) ? (
                    <Image source={{uri: (detailIncident.attachments[0].url || detailIncident.attachments[0].dataUrl) as string}} style={styles.detailImage} resizeMode="cover" />
                  ) : (
                    <AttachmentLink attachment={{originalName: detailIncident.attachments[0].originalName, size: detailIncident.attachments[0].size, url: detailIncident.attachments[0].url || detailIncident.attachments[0].dataUrl}} />
                  )}
                </View>
              )}
            </View>

            {detailIncident.status === 'open' && (
              <TouchableOpacity style={[styles.editButton, {borderColor: colors.primary}]} onPress={startEdit}>
                <Ionicons name="create-outline" size={18} color={colors.primary} />
                <Text style={[styles.editButtonText, {color: colors.primary}]}>Edit report</Text>
              </TouchableOpacity>
            )}

            <Text style={[styles.sectionTitle, styles.detailSectionTitle, {color: colors.foreground}]}>Timeline</Text>
            <View style={[styles.informationCard, {backgroundColor: colors.card, borderColor: colors.border}]}>
              {(detailIncident.updates || []).length === 0 && (
                <Text style={{color: colors.mutedForeground, padding: 16}}>No updates yet.</Text>
              )}
              {(detailIncident.updates || []).map((update, index) => (
                <View
                  key={update.id}
                  style={[
                    styles.timelineItem,
                    index !== (detailIncident.updates!.length - 1) && {
                      borderBottomColor: colors.border,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                  ]}>
                  <View style={[styles.timelineDot, {backgroundColor: colors.primary}]} />
                  <View style={styles.flexOne}>
                    <Text style={[styles.timelineMessage, {color: colors.foreground}]}>{update.message}</Text>
                    <Text style={[styles.timelineMeta, {color: colors.mutedForeground}]}>
                      {update.author?.name || 'System'} · {new Date(update.createdAt).toLocaleString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <FieldLabel>Add a note</FieldLabel>
            <View style={styles.noteRow}>
              <TextInput
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Share an update on this incident"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, styles.noteInput, {color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border}]}
                multiline
              />
              <TouchableOpacity
                style={[styles.noteButton, (!noteText.trim() || noteSubmitting) && styles.noteButtonDisabled]}
                disabled={!noteText.trim() || noteSubmitting}
                onPress={submitNote}>
                {noteSubmitting ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={17} color="#fff" />}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    );
  }

  // --- Form view (create / edit) -----------------------------------------
  if (view === 'form') {
    return (
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={[styles.container, {backgroundColor: colors.background}]}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            style={styles.backRow}
            onPress={() => {
              resetForm();
              if (!editingId && onClose) return onClose();
              setView(editingId ? 'detail' : 'list');
            }}>
            <Ionicons name="arrow-back" size={22} color={colors.foreground} />
            <Text style={[styles.backText, {color: colors.foreground}]}>{editingId ? 'Incident details' : 'Incident reports'}</Text>
          </TouchableOpacity>

          <View style={[styles.formCard, {backgroundColor: colors.card, borderColor: colors.border}]}>
            <View style={styles.formHeadingRow}>
              <View style={styles.formIcon}>
                <Ionicons name="document-text-outline" size={23} color="#fff" />
              </View>
              <View style={{flex: 1}}>
                <Text style={[styles.formTitle, {color: colors.foreground}]}>{editingId ? 'Edit incident report' : 'Report an incident'}</Text>
                <Text style={[styles.formSubtitle, {color: colors.mutedForeground}]}>Provide accurate information for the fleet team.</Text>
              </View>
            </View>

            <TextField
              label="Title"
              required
              value={title}
              onChangeText={text => {
                setTitle(text);
                if (formErrors.title) setFormErrors(current => ({...current, title: undefined}));
              }}
              placeholder="Short summary, e.g. Rear-end collision"
              maxLength={120}
              autoCapitalize="sentences"
              returnKeyType="next"
              error={formErrors.title}
            />

            <FieldLabel required>Incident type</FieldLabel>
            <SelectField
              value={type ? incidentTypeLabel(type) : ''}
              placeholder="Select incident type"
              icon={type ? incidentTypeIcon(type) : 'alert-circle-outline'}
              onPress={() => setPicker('type')}
            />
            {!!formErrors.type && (
              <View style={styles.fieldError}>
                <Ionicons name="alert-circle" size={14} color={ui.danger} />
                <Text style={[styles.fieldErrorText, {color: ui.danger}]}>{formErrors.type}</Text>
              </View>
            )}

            <FieldLabel required>Severity</FieldLabel>
            <SelectField value={severityLabel(severity)} placeholder="Select severity" icon="speedometer-outline" onPress={() => setPicker('severity')} />

            {!editingId && (
              <>
                <FieldLabel>Date & time</FieldLabel>
                <View style={[styles.input, styles.disabledInput, {borderColor: colors.border}]}>
                  <Ionicons name="time-outline" size={19} color={colors.mutedForeground} />
                  <Text style={{color: colors.mutedForeground}}>{new Date().toLocaleString()}</Text>
                </View>
              </>
            )}

            <TextField
              label="Location"
              required
              icon="location-outline"
              value={location}
              onChangeText={text => {
                setLocation(text);
                if (formErrors.location) setFormErrors(current => ({...current, location: undefined}));
              }}
              placeholder="Enter incident location"
              error={formErrors.location}
            />

            <FieldLabel>Vehicle</FieldLabel>
            <SelectField
              value={vehicleId ? vehicles.find(v => Number(v.id) === vehicleId)?.licensePlate || `Vehicle ${vehicleId}` : ''}
              placeholder="Select vehicle (optional)"
              icon="car-outline"
              onPress={() => setPicker('vehicle')}
            />

            <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Describe what happened" multiline />

            <TextField label="Action taken" value={actionTaken} onChangeText={setActionTaken} placeholder="Describe any immediate action taken" multiline />

            {!editingId && (
              <>
                <FieldLabel>Attachment</FieldLabel>
                <TouchableOpacity style={[styles.upload, {borderColor: colors.border}]} onPress={selectAttachment}>
                  {attachmentAsset ? (
                    <>
                      <Image source={{uri: attachmentAsset.uri}} style={styles.preview} />
                      <View style={{flex: 1}}>
                        <Text style={[styles.uploadTitle, {color: colors.foreground}]}>Evidence attached</Text>
                        <Text style={{color: colors.mutedForeground}}>Tap to replace the image</Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <Ionicons name="cloud-upload-outline" size={32} color={colors.primary} />
                      <View style={{flex: 1}}>
                        <Text style={[styles.uploadTitle, {color: colors.foreground}]}>Upload evidence</Text>
                        <Text style={{color: colors.mutedForeground}}>Select an image from your phone</Text>
                      </View>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.cancelButton, {borderColor: colors.border}]}
                onPress={() => {
                  resetForm();
                  if (!editingId && onClose) return onClose();
                  setView(editingId ? 'detail' : 'list');
                }}>
                <Text style={{color: colors.foreground, fontWeight: '700'}}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.submitButton, submitting && styles.submitButtonDisabled]} disabled={submitting} onPress={submit}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="send" size={17} color="#fff" />
                    <Text style={styles.submitText}>{editingId ? 'Save changes' : 'Submit report'}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
        <OptionModal
          mode={picker}
          onClose={() => setPicker(null)}
          onSelect={value => {
            if (picker === 'type') setType(value as IncidentType);
            if (picker === 'severity') setSeverity(value as IncidentSeverity);
            if (picker === 'vehicle') setVehicleId(value ? Number(value) : undefined);
            setPicker(null);
          }}
        />
      </KeyboardAvoidingView>
    );
  }

  // --- List view -----------------------------------------------------------
  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={styles.overviewContent}>
        <View style={styles.searchRow}>
          <SearchInput value={search} onChangeText={setSearch} placeholder="Search incidents" style={styles.searchField} />
          <TouchableOpacity style={styles.newButton} onPress={openNewReportForm}>
            <Ionicons name="add" size={23} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={[styles.summaryCard, {backgroundColor: colors.card, borderColor: colors.border}]}>
          <View>
            <Text style={[styles.summaryLabel, {color: colors.mutedForeground}]}>Total incidents</Text>
            <Text style={[styles.summaryValue, {color: colors.foreground}]}>{incidents.length}</Text>
          </View>
          <View style={styles.summaryIcon}>
            <Ionicons name="document-text-outline" size={25} color={colors.primary} />
          </View>
        </View>

        <Text style={[styles.sectionTitle, {color: colors.foreground}]}>Incident overview</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}>
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{color: colors.mutedForeground}}>Loading incident reports...</Text>
          </View>
        )}

        {!loading && !!listError && (
          <View style={styles.error}>
            <Ionicons name="alert-circle" size={20} color="#dc2626" />
            <Text style={styles.errorText}>{listError}</Text>
            <TouchableOpacity onPress={() => load()}>
              <Text style={styles.retry}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !listError && filteredIncidents.length === 0 && (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, {backgroundColor: colors.primary + '14'}]}>
              <Ionicons name="shield-checkmark-outline" size={42} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, {color: colors.foreground}]}>{search ? 'No matching incidents' : 'No incidents reported'}</Text>
            <Text style={[styles.emptyText, {color: colors.mutedForeground}]}>
              {search ? 'Try a different search term.' : 'If something happens during a job, report it here with the important details.'}
            </Text>
            {!search && (
              <TouchableOpacity style={styles.emptyButton} onPress={openNewReportForm}>
                <Ionicons name="add-circle-outline" size={19} color="#fff" />
                <Text style={styles.submitText}>Report incident</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!loading &&
          !listError &&
          filteredIncidents.map(item => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => openIncident(item.id)}
              style={[styles.incidentCard, {backgroundColor: colors.card, borderColor: colors.border}]}>
              <View style={styles.incidentHeader}>
                <View style={[styles.incidentIcon, {backgroundColor: severityColor(item.severity) + '18'}]}>
                  <Ionicons name={incidentTypeIcon(item.incidentType)} size={22} color={severityColor(item.severity)} />
                </View>
                <View style={styles.flexOne}>
                  <Text style={[styles.incidentId, {color: colors.foreground}]}>{item.incidentID}</Text>
                  <Text style={{color: colors.mutedForeground}} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, {color: colors.mutedForeground}]}>Severity</Text>
                <Text style={{color: severityColor(item.severity), fontWeight: '700'}}>{severityLabel(item.severity)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, {color: colors.mutedForeground}]}>Date & time</Text>
                <Text style={[styles.detailValue, {color: colors.foreground}]}>{new Date(item.dateTime).toLocaleString()}</Text>
              </View>
              <View style={styles.cardLocationRow}>
                <Text style={[styles.detailLabel, {color: colors.mutedForeground}]}>Location</Text>
                <Text numberOfLines={2} style={[styles.detailValue, {color: colors.foreground}]}>
                  {item.location}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
              </View>
            </TouchableOpacity>
          ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  center: {alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 60},
  overviewContent: {paddingHorizontal: 16, paddingTop: 16},
  searchRow: {flexDirection: 'row', gap: 10},
  newButton: {width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#911403'},
  summaryCard: {marginTop: 14, borderWidth: 1, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  summaryLabel: {fontSize: 13, fontWeight: '600'},
  summaryValue: {fontSize: 29, fontWeight: '800', marginTop: 3},
  summaryIcon: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#91140314'},
  sectionTitle: {fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 10},
  listContent: {paddingHorizontal: 16, paddingBottom: 32},
  empty: {alignItems: 'center', paddingHorizontal: 30, paddingTop: 42},
  emptyIcon: {width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {fontSize: 19, fontWeight: '800', marginTop: 16},
  emptyText: {textAlign: 'center', lineHeight: 21, marginTop: 7},
  emptyButton: {marginTop: 20, backgroundColor: '#911403', borderRadius: 11, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 7},
  error: {backgroundColor: '#fef2f2', padding: 14, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  errorText: {color: '#991b1b', flex: 1},
  retry: {color: '#911403', fontWeight: '700'},
  incidentCard: {borderWidth: 1, borderRadius: 14, padding: 15, marginBottom: 12, elevation: 2},
  incidentHeader: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14},
  incidentIcon: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  incidentId: {fontSize: 16, fontWeight: '800'},
  statusBadge: {paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 4},
  statusText: {fontSize: 11, fontWeight: '800'},
  detailRow: {flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8},
  detailLabel: {fontSize: 13},
  detailValue: {flex: 1, textAlign: 'right', fontSize: 13},
  cardLocationRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8},
  formContent: {padding: 16, paddingBottom: 32},
  backRow: {flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14},
  backText: {fontSize: 16, fontWeight: '700'},
  formCard: {borderWidth: 1, borderRadius: 16, padding: 16},
  formHeadingRow: {flexDirection: 'row', gap: 12, marginBottom: 22},
  formIcon: {width: 45, height: 45, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#911403'},
  formTitle: {fontSize: 20, fontWeight: '800'},
  formSubtitle: {fontSize: 13, lineHeight: 18, marginTop: 3},
  label: {fontSize: 14, fontWeight: '700', marginBottom: 7, marginTop: 13},
  required: {color: '#dc2626'},
  fieldError: {flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6},
  fieldErrorText: {flex: 1, fontSize: 12, fontWeight: '500'},
  searchField: {flex: 1},
  input: {minHeight: 50, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15, flexDirection: 'row', alignItems: 'center', gap: 9},
  select: {justifyContent: 'space-between'},
  inputValue: {flexDirection: 'row', alignItems: 'center', gap: 9},
  disabledInput: {backgroundColor: '#64748b10'},
  textArea: {height: 100, paddingTop: 13},
  upload: {minHeight: 82, borderWidth: 1, borderStyle: 'dashed', borderRadius: 11, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12},
  uploadTitle: {fontWeight: '700', marginBottom: 3},
  preview: {width: 54, height: 54, borderRadius: 8},
  actions: {flexDirection: 'row', gap: 10, marginTop: 24},
  cancelButton: {flex: 1, height: 49, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  submitButton: {flex: 2, height: 49, borderRadius: 10, backgroundColor: '#911403', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7},
  submitButtonDisabled: {opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '800'},
  modalOverlay: {flex: 1, backgroundColor: '#00000070', justifyContent: 'center', padding: 24},
  optionSheet: {borderRadius: 16, padding: 18, maxHeight: '70%'},
  optionScroll: {flexGrow: 0},
  optionTitle: {fontSize: 18, fontWeight: '800', marginBottom: 8},
  option: {height: 50, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  colorDot: {width: 12, height: 12, borderRadius: 6},
  flexOne: {flex: 1},
  detailContent: {padding: 16, paddingBottom: 32},
  detailHero: {borderWidth: 1, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12},
  detailHeroIcon: {width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center'},
  detailId: {fontSize: 21, fontWeight: '900'},
  detailType: {fontSize: 15, marginTop: 3},
  detailSectionTitle: {marginBottom: 10},
  informationCard: {borderWidth: 1, borderRadius: 16, paddingHorizontal: 16},
  detailItem: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 15},
  detailFieldIcon: {width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center'},
  detailItemLabel: {fontSize: 12, fontWeight: '600'},
  detailItemValue: {fontSize: 15, fontWeight: '700', marginTop: 3, lineHeight: 21},
  detailItemHeading: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10},
  attachmentSection: {paddingVertical: 15},
  detailImage: {width: '100%', height: 190, borderRadius: 12},
  editButton: {marginTop: 14, height: 46, borderWidth: 1.5, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  editButtonText: {fontWeight: '800'},
  timelineItem: {flexDirection: 'row', gap: 12, paddingVertical: 14},
  timelineDot: {width: 9, height: 9, borderRadius: 5, marginTop: 6},
  timelineMessage: {fontSize: 14.5, lineHeight: 20, fontWeight: '600'},
  timelineMeta: {fontSize: 12, marginTop: 4},
  noteRow: {flexDirection: 'row', gap: 10, alignItems: 'flex-end'},
  noteInput: {flex: 1, minHeight: 50, maxHeight: 110, paddingTop: 13},
  noteButton: {width: 48, height: 48, borderRadius: 10, backgroundColor: '#911403', alignItems: 'center', justifyContent: 'center'},
  noteButtonDisabled: {opacity: 0.5},
});

export default DriverIncidentsScreen;
