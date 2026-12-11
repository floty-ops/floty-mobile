import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTheme} from '../contexts/ThemeContext';
import driverService, {DriverJob} from '../services/driver.service';

interface Props { jobId: number; onBack: () => void; }

const DriverJobDetailScreen: React.FC<Props> = ({jobId, onBack}) => {
  const {colors} = useTheme();
  const [job, setJob] = useState<DriverJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setJob(await driverService.getJob(jobId)); }
    catch (e: any) { setError(e?.message || 'Unable to load job details.'); }
    finally { setLoading(false); }
  }, [jobId]);
  useEffect(() => { load(); }, [load]);

  const changeStatus = async (action: 'start' | 'end') => {
    setUpdating(true);
    try {
      const updated = action === 'start' ? await driverService.startJob(jobId) : await driverService.endJob(jobId);
      setJob(updated);
    } catch (e: any) { Alert.alert('Unable to update job', e?.message || 'Please try again.'); }
    finally { setUpdating(false); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!job || error) return <View style={styles.center}><Text style={{color:'#dc2626'}}>{error || 'Job not found'}</Text><TouchableOpacity onPress={onBack}><Text style={{color:colors.primary,fontWeight:'700'}}>Back to jobs</Text></TouchableOpacity></View>;

  const canStart = job.status === 'assigned';
  const canEnd = job.status === 'in_progress' || job.status === 'in-progress';
  return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={styles.content}>
    <View style={[styles.card,{backgroundColor:colors.card,borderColor:colors.border}]}>
      <Text style={[styles.title,{color:colors.foreground}]}>{job.jobTitle}</Text>
      <Text style={[styles.status,{color:colors.primary}]}>{job.status.replace(/_/g,' ').toUpperCase()}</Text>
      {!!job.description && <Text style={{color:colors.mutedForeground,marginTop:10}}>{job.description}</Text>}
      <Info icon="calendar-outline" label="Start" value={job.startTime ? new Date(job.startTime).toLocaleString() : 'Not scheduled'} color={colors.foreground}/>
      <Info icon="time-outline" label="End" value={job.completionTime ? new Date(job.completionTime).toLocaleString() : 'Not scheduled'} color={colors.foreground}/>
      <Info icon="car-outline" label="Vehicle" value={job.assignedVehicle?.licensePlate || job.assignedVehicle?.name || 'Not assigned'} color={colors.foreground}/>
      <Info icon="navigate-outline" label="Planned distance" value={job.distance != null ? `${job.distance} km` : 'Not available'} color={colors.foreground}/>
    </View>

    <Text style={[styles.sectionTitle,{color:colors.foreground}]}>Route checkpoints</Text>
    {(job.checkpoints || []).map((cp,index) => <View key={cp.id || String(index)} style={[styles.checkpoint,{backgroundColor:colors.card,borderColor:colors.border}]}>
      <View style={styles.marker}><Text style={styles.markerText}>{index+1}</Text></View>
      <View style={{flex:1}}><Text style={{color:colors.foreground,fontWeight:'700'}}>{cp.name || `Checkpoint ${index+1}`}</Text><Text style={{color:colors.mutedForeground,marginTop:3}}>{cp.address || cp.location?.address || 'Address not available'}</Text>{!!cp.scheduledTime && <Text style={{color:colors.mutedForeground,marginTop:3}}>Scheduled: {cp.scheduledTime}</Text>}<Text style={{color: cp.status === 'completed' ? '#16a34a' : colors.primary,marginTop:5,fontWeight:'600'}}>{(cp.status || 'pending').replace(/_/g,' ')}</Text></View>
    </View>)}
    {job.checkpoints?.length === 0 && <Text style={{color:colors.mutedForeground}}>No checkpoints configured.</Text>}

    {(canStart || canEnd) && <TouchableOpacity disabled={updating} onPress={() => changeStatus(canStart ? 'start' : 'end')} style={[styles.action,{backgroundColor:canStart?'#16a34a':'#911403',opacity:updating?0.6:1}]}>{updating?<ActivityIndicator color="#fff"/>:<><Ionicons name={canStart?'play':'checkmark-circle'} size={20} color="#fff"/><Text style={styles.actionText}>{canStart?'Start Job':'Complete Job'}</Text></>}</TouchableOpacity>}
  </ScrollView>;
};

const Info=({icon,label,value,color}:{icon:string;label:string;value:string;color:string})=><View style={styles.info}><Ionicons name={icon} size={19} color="#911403"/><View><Text style={{color:'#6b7280',fontSize:12}}>{label}</Text><Text style={{color,fontWeight:'600'}}>{value}</Text></View></View>;
const styles=StyleSheet.create({content:{padding:16,paddingBottom: 32},center:{flex:1,alignItems:'center',justifyContent:'center',gap:12},card:{borderWidth:1,borderRadius:14,padding:16},title:{fontSize:22,fontWeight:'800'},status:{fontSize:12,fontWeight:'800',marginTop:6},info:{flexDirection:'row',alignItems:'center',gap:12,marginTop:15},sectionTitle:{fontSize:18,fontWeight:'800',marginTop:22,marginBottom:10},checkpoint:{flexDirection:'row',gap:12,padding:14,borderRadius:12,borderWidth:1,marginBottom:10},marker:{width:30,height:30,borderRadius:15,backgroundColor:'#911403',alignItems:'center',justifyContent:'center'},markerText:{color:'#fff',fontWeight:'800'},action:{marginTop:20,borderRadius:12,padding:15,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},actionText:{color:'#fff',fontSize:16,fontWeight:'800'}});
export default DriverJobDetailScreen;
