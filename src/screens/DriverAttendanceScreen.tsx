import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useAuth} from '../contexts/AuthContext';
import {useTheme} from '../contexts/ThemeContext';
import driverService, {DriverAttendance} from '../services/driver.service';

const toDate = (date: Date) => date.toISOString().slice(0,10);
const DriverAttendanceScreen: React.FC = () => {
  const {user} = useAuth(); const {colors}=useTheme();
  const [date,setDate]=useState(toDate(new Date())); const [records,setRecords]=useState<DriverAttendance[]>([]);
  const [loading,setLoading]=useState(true); const [refreshing,setRefreshing]=useState(false); const [error,setError]=useState('');
  const load=useCallback(async(refresh=false)=>{if(!user)return;refresh?setRefreshing(true):setLoading(true);setError('');try{setRecords(await driverService.getMyAttendance(date,user.userId || user.id,user.clientId));}catch(e:any){setError(e?.message||'Unable to load attendance.');}finally{setLoading(false);setRefreshing(false);}},[date,user]);
  useEffect(()=>{load();},[load]);
  const move=(days:number)=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+days);setDate(toDate(d));};
  if(loading)return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary}/></View>;
  return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>load(true)} tintColor={colors.primary}/>}>
    <View style={[styles.dateBar,{backgroundColor:colors.card,borderColor:colors.border}]}><TouchableOpacity onPress={()=>move(-1)}><Ionicons name="chevron-back" size={24} color={colors.primary}/></TouchableOpacity><View style={{alignItems:'center'}}><Text style={{color:colors.mutedForeground,fontSize:12}}>Attendance date</Text><Text style={{color:colors.foreground,fontSize:17,fontWeight:'800'}}>{new Date(`${date}T12:00:00`).toLocaleDateString()}</Text></View><TouchableOpacity disabled={date===toDate(new Date())} onPress={()=>move(1)}><Ionicons name="chevron-forward" size={24} color={date===toDate(new Date())?colors.border:colors.primary}/></TouchableOpacity></View>
    {!!error&&<Text style={styles.error}>{error}</Text>}
    {!error&&records.length===0&&<View style={styles.empty}><Ionicons name="calendar-outline" size={48} color={colors.mutedForeground}/><Text style={{color:colors.foreground,fontWeight:'700',fontSize:18}}>No attendance record</Text><Text style={{color:colors.mutedForeground,textAlign:'center'}}>No attendance was recorded for you on this date.</Text></View>}
    {records.map(record=><View key={record.id} style={[styles.card,{backgroundColor:colors.card,borderColor:colors.border}]}><View style={styles.row}><Text style={[styles.vehicle,{color:colors.foreground}]}>{record.vehicle?.licensePlate||record.vehicle?.plateNumber||record.vehicle?.name||`Vehicle ${record.vehicleId}`}</Text><Text style={[styles.badge,{color:record.status==='late'?'#d97706':record.status==='present'?'#16a34a':'#dc2626'}]}>{record.status.replace('_',' ').toUpperCase()}</Text></View><Info label="Shift" value={record.shift?`${record.shift.name} (${record.shift.startTime} - ${record.shift.endTime})`:'Not assigned'} color={colors.foreground}/><View style={styles.times}><Info label="Check in" value={record.checkInTime||'—'} color={colors.foreground}/><Info label="Check out" value={record.checkOutTime||'—'} color={colors.foreground}/></View><View style={styles.times}><Info label="Duration" value={record.duration||'—'} color={colors.foreground}/><Info label="Late by" value={record.lateBy||'—'} color={colors.foreground}/></View>{!!record.geofence&&<Info label="Geofence" value={record.geofence} color={colors.foreground}/>}</View>)}
  </ScrollView>;
};
const Info=({label,value,color}:{label:string;value:string;color:string})=><View style={{flex:1,marginTop:12}}><Text style={{color:'#6b7280',fontSize:12}}>{label}</Text><Text style={{color,fontWeight:'600',marginTop:2}}>{value}</Text></View>;
const styles=StyleSheet.create({content:{padding:16,paddingBottom:100},center:{flex:1,alignItems:'center',justifyContent:'center'},dateBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderWidth:1,borderRadius:12,padding:14,marginBottom:16},card:{borderWidth:1,borderRadius:14,padding:16,marginBottom:12},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},vehicle:{fontSize:18,fontWeight:'800'},badge:{fontSize:12,fontWeight:'800'},times:{flexDirection:'row',gap:16},empty:{alignItems:'center',paddingVertical:60,gap:8},error:{color:'#dc2626',backgroundColor:'#fef2f2',padding:14,borderRadius:10}});
export default DriverAttendanceScreen;
