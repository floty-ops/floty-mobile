import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTheme} from '../contexts/ThemeContext';
import driverService, {DriverJob, DriverJobStats} from '../services/driver.service';

interface Props { onJobPress: (jobId: number) => void; }

const filters = [
  {label: 'All', value: 'all'},
  {label: 'Assigned', value: 'assigned'},
  {label: 'In progress', value: 'in_progress'},
  {label: 'Completed', value: 'completed'},
];

const DriverJobsScreen: React.FC<Props> = ({onJobPress}) => {
  const {colors} = useTheme();
  const [jobs, setJobs] = useState<DriverJob[]>([]);
  const [stats, setStats] = useState<DriverJobStats | null>(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [list, summary] = await Promise.all([
        driverService.getMyJobs(filter),
        driverService.getJobStats(),
      ]);
      setJobs(list.jobs || []);
      setStats(summary);
    } catch (e: any) {
      setError(e?.message || 'Unable to load your jobs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const statusColor = (status: string) => {
    if (status === 'completed') return '#16a34a';
    if (status === 'in_progress' || status === 'in-progress') return '#2563eb';
    if (status === 'cancelled') return '#dc2626';
    if (status === 'delayed') return '#d97706';
    return '#64748b';
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /><Text style={{color: colors.mutedForeground}}>Loading assigned jobs...</Text></View>;
  }

  return (
    <ScrollView style={[styles.container, {backgroundColor: colors.background}]} contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}>
      <View style={styles.statsRow}>
        <View style={[styles.stat, {backgroundColor: colors.card, borderColor: colors.border}]}><Text style={[styles.statValue, {color: colors.foreground}]}>{stats?.todayJobs || 0}</Text><Text style={[styles.statLabel, {color: colors.mutedForeground}]}>Today</Text></View>
        <View style={[styles.stat, {backgroundColor: colors.card, borderColor: colors.border}]}><Text style={[styles.statValue, {color: '#2563eb'}]}>{stats?.activeJobs || 0}</Text><Text style={[styles.statLabel, {color: colors.mutedForeground}]}>Active</Text></View>
        <View style={[styles.stat, {backgroundColor: colors.card, borderColor: colors.border}]}><Text style={[styles.statValue, {color: '#16a34a'}]}>{stats?.completedJobs || 0}</Text><Text style={[styles.statLabel, {color: colors.mutedForeground}]}>Completed</Text></View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map(item => <TouchableOpacity key={item.value} onPress={() => setFilter(item.value)} style={[styles.filter, {borderColor: colors.border}, filter === item.value && styles.activeFilter]}><Text style={{color: filter === item.value ? '#fff' : colors.foreground, fontWeight: '600'}}>{item.label}</Text></TouchableOpacity>)}
      </ScrollView>

      {!!error && <View style={styles.error}><Ionicons name="alert-circle" size={20} color="#dc2626" /><Text style={styles.errorText}>{error}</Text><TouchableOpacity onPress={() => load()}><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
      {!error && jobs.length === 0 && <View style={styles.empty}><Ionicons name="briefcase-outline" size={48} color={colors.mutedForeground} /><Text style={[styles.emptyTitle, {color: colors.foreground}]}>No assigned jobs</Text><Text style={{color: colors.mutedForeground}}>Your assigned jobs will appear here.</Text></View>}

      {jobs.map(job => (
        <TouchableOpacity key={job.id} onPress={() => onJobPress(job.id)} activeOpacity={0.75} style={[styles.card, {backgroundColor: colors.card, borderColor: colors.border}]}>
          <View style={styles.cardHeader}><Text style={[styles.title, {color: colors.foreground}]} numberOfLines={2}>{job.jobTitle}</Text><View style={[styles.badge, {backgroundColor: `${statusColor(job.status)}20`}]}><Text style={{color: statusColor(job.status), fontWeight: '700', fontSize: 11}}>{job.status.replace(/_/g, ' ').toUpperCase()}</Text></View></View>
          {!!job.description && <Text numberOfLines={2} style={{color: colors.mutedForeground, marginBottom: 12}}>{job.description}</Text>}
          <View style={styles.meta}><Ionicons name="calendar-outline" size={16} color={colors.mutedForeground} /><Text style={{color: colors.mutedForeground}}>{job.startTime ? new Date(job.startTime).toLocaleString() : 'Not scheduled'}</Text></View>
          <View style={styles.meta}><Ionicons name="car-outline" size={16} color={colors.mutedForeground} /><Text style={{color: colors.mutedForeground}}>{job.assignedVehicle?.licensePlate || job.assignedVehicle?.name || 'Vehicle not assigned'}</Text></View>
          <View style={styles.meta}><Ionicons name="location-outline" size={16} color={colors.mutedForeground} /><Text style={{color: colors.mutedForeground}}>{job.checkpoints?.length || 0} checkpoints</Text></View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container:{flex:1}, content:{padding:16,paddingBottom:100}, center:{flex:1,alignItems:'center',justifyContent:'center',gap:12},
  statsRow:{flexDirection:'row',gap:10,marginBottom:16}, stat:{flex:1,borderWidth:1,borderRadius:12,padding:12,alignItems:'center'}, statValue:{fontSize:24,fontWeight:'800'}, statLabel:{fontSize:12,marginTop:2},
  filters:{gap:8,paddingBottom:16}, filter:{paddingHorizontal:14,paddingVertical:9,borderWidth:1,borderRadius:20}, activeFilter:{backgroundColor:'#911403',borderColor:'#911403'},
  card:{borderWidth:1,borderRadius:14,padding:16,marginBottom:12,elevation:2}, cardHeader:{flexDirection:'row',alignItems:'flex-start',gap:8,marginBottom:8}, title:{fontSize:17,fontWeight:'700',flex:1}, badge:{paddingHorizontal:8,paddingVertical:5,borderRadius:8}, meta:{flexDirection:'row',alignItems:'center',gap:8,marginTop:7},
  empty:{alignItems:'center',paddingVertical:60,gap:8}, emptyTitle:{fontSize:18,fontWeight:'700'}, error:{backgroundColor:'#fef2f2',padding:14,borderRadius:10,flexDirection:'row',alignItems:'center',gap:8,marginBottom:12}, errorText:{color:'#991b1b',flex:1}, retry:{color:'#911403',fontWeight:'700'},
});
export default DriverJobsScreen;
