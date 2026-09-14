import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useAuth} from '../contexts/AuthContext';
import {useTheme} from '../contexts/ThemeContext';
import driverService, {DriverAttendance, DriverJobStats, DriverLiveVehicle} from '../services/driver.service';

interface Props {
  onViewLiveTracking: () => void;
  onViewJobs: () => void;
  onViewAttendance: () => void;
}

const DriverDashboardScreen: React.FC<Props> = ({onViewLiveTracking, onViewJobs, onViewAttendance}) => {
  const {colors} = useTheme();
  const {user} = useAuth();
  const [vehicles, setVehicles] = useState<DriverLiveVehicle[]>([]);
  const [stats, setStats] = useState<DriverJobStats | null>(null);
  const [attendance, setAttendance] = useState<DriverAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (!user) return;
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    const today = new Date().toISOString().slice(0, 10);
    const results = await Promise.allSettled([
      driverService.getAssignedVehicles(user.clientId),
      driverService.getJobStats(),
      driverService.getMyAttendance(today, user.userId || user.id, user.clientId),
    ]);
    if (results[0].status === 'fulfilled') setVehicles(results[0].value);
    if (results[1].status === 'fulfilled') setStats(results[1].value);
    if (results[2].status === 'fulfilled') setAttendance(results[2].value[0] || null);
    if (results.every(result => result.status === 'rejected')) {
      setError('Unable to load dashboard data. Pull down to try again.');
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const vehicleStats = useMemo(() => ({
    active: vehicles.filter(v => v.status === 'active').length,
    idle: vehicles.filter(v => v.status === 'idle').length,
    inactive: vehicles.filter(v => v.status === 'inactive').length,
  }), [vehicles]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary}/><Text style={{color: colors.mutedForeground}}>Loading your dashboard...</Text></View>;

  const cards = [
    {label: 'Assigned vehicles', value: vehicles.length, icon: 'car', color: '#2563eb'},
    {label: "Today's jobs", value: stats?.todayJobs || 0, icon: 'briefcase', color: '#7c3aed'},
    {label: 'Active jobs', value: stats?.activeJobs || 0, icon: 'navigate-circle', color: '#d97706'},
    {label: 'Completed jobs', value: stats?.completedJobs || 0, icon: 'checkmark-circle', color: '#16a34a'},
  ];

  return <ScrollView style={[styles.container, {backgroundColor: colors.background}]} contentContainerStyle={styles.content}
    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary}/> }>
    <Text style={[styles.greeting, {color: colors.foreground}]}>Welcome, {user?.name?.split(' ')[0] || 'Driver'}</Text>
    <Text style={[styles.subtext, {color: colors.mutedForeground}]}>Here is your live work overview</Text>
    {!!error && <View style={styles.error}><Ionicons name="alert-circle" size={20} color="#dc2626"/><Text style={styles.errorText}>{error}</Text></View>}

    <View style={styles.grid}>{cards.map(card => <View key={card.label} style={[styles.card, {backgroundColor: colors.card, borderColor: colors.border}]}>
      <View style={[styles.iconBox, {backgroundColor: `${card.color}18`}]}><Ionicons name={card.icon as any} size={23} color={card.color}/></View>
      <Text style={[styles.value, {color: colors.foreground}]}>{card.value}</Text><Text style={[styles.label, {color: colors.mutedForeground}]}>{card.label}</Text>
    </View>)}</View>

    <TouchableOpacity style={[styles.panel, {backgroundColor: colors.card, borderColor: colors.border}]} onPress={onViewLiveTracking} activeOpacity={0.75}>
      <View style={styles.panelHeader}><View><Text style={[styles.panelTitle, {color: colors.foreground}]}>Live Tracking</Text><Text style={{color: colors.mutedForeground}}>Your assigned vehicles only</Text></View><Ionicons name="chevron-forward" size={22} color={colors.primary}/></View>
      <View style={styles.statusRow}>
        {[['Active', vehicleStats.active, '#16a34a', 'checkmark-circle'], ['Idle', vehicleStats.idle, '#eab308', 'pause-circle'], ['Inactive', vehicleStats.inactive, '#64748b', 'warning']].map(([label, value, color, icon]) => <View key={String(label)} style={styles.statusItem}><Ionicons name={icon as any} size={20} color={String(color)}/><Text style={[styles.statusValue, {color: colors.foreground}]}>{value}</Text><Text style={[styles.statusLabel, {color: colors.mutedForeground}]}>{label}</Text></View>)}
      </View>
      {vehicles.length === 0 && <Text style={[styles.emptyText, {color: colors.mutedForeground}]}>No vehicle is currently assigned to you.</Text>}
    </TouchableOpacity>

    <TouchableOpacity style={[styles.panel, {backgroundColor: colors.card, borderColor: colors.border}]} onPress={onViewAttendance} activeOpacity={0.75}>
      <View style={styles.panelHeader}><View><Text style={[styles.panelTitle, {color: colors.foreground}]}>Today's Attendance</Text><Text style={{color: colors.mutedForeground}}>{attendance ? attendance.status.replace('_', ' ') : 'No attendance record yet'}</Text></View><Ionicons name="calendar" size={24} color="#038091"/></View>
      {attendance && <View style={styles.attendanceRow}><Text style={{color: colors.foreground}}>Check in: {attendance.checkInTime || '—'}</Text><Text style={{color: colors.foreground}}>Duration: {attendance.duration || '—'}</Text></View>}
    </TouchableOpacity>

    <TouchableOpacity style={styles.jobsButton} onPress={onViewJobs}><Ionicons name="briefcase-outline" size={20} color="#fff"/><Text style={styles.jobsButtonText}>View My Jobs</Text></TouchableOpacity>
  </ScrollView>;
};

const styles = StyleSheet.create({
  container:{flex:1}, content:{padding:16,paddingBottom:110}, center:{flex:1,alignItems:'center',justifyContent:'center',gap:12},
  greeting:{fontSize:24,fontWeight:'800'}, subtext:{fontSize:14,marginTop:3,marginBottom:18}, error:{flexDirection:'row',gap:8,backgroundColor:'#fef2f2',padding:12,borderRadius:10,marginBottom:12},errorText:{color:'#991b1b',flex:1},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:10}, card:{width:'48%',borderWidth:1,borderRadius:14,padding:14,minHeight:125}, iconBox:{width:42,height:42,borderRadius:11,alignItems:'center',justifyContent:'center',marginBottom:10},value:{fontSize:25,fontWeight:'800'},label:{fontSize:13,marginTop:2},
  panel:{borderWidth:1,borderRadius:14,padding:16,marginTop:14},panelHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},panelTitle:{fontSize:17,fontWeight:'700',marginBottom:3},statusRow:{flexDirection:'row',marginTop:18},statusItem:{flex:1,alignItems:'center'},statusValue:{fontSize:22,fontWeight:'800',marginTop:3},statusLabel:{fontSize:12,marginTop:2},emptyText:{textAlign:'center',marginTop:14},attendanceRow:{flexDirection:'row',justifyContent:'space-between',marginTop:15},
  jobsButton:{backgroundColor:'#911403',borderRadius:12,padding:15,marginTop:14,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8},jobsButtonText:{color:'#fff',fontSize:16,fontWeight:'700'},
});
export default DriverDashboardScreen;
