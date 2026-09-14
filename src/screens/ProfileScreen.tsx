import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import {useAuth} from '../contexts/AuthContext';
import {useTheme} from '../contexts/ThemeContext';
import authService from '../services/auth.service';

const ProfileScreen: React.FC = () => {
  const {colors} = useTheme();
  const {user, refreshProfile} = useAuth();
  const [form, setForm] = useState({name:'', email:'', phone:'', address:'', dob:'', gender:'', profileImage:''});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const populate = useCallback((profile: any) => setForm({
    name: profile?.name || '', email: profile?.email || '', phone: profile?.phone || '', address: profile?.address || '',
    dob: profile?.dob ? String(profile.dob).slice(0, 10) : '', gender: profile?.gender || '',
    profileImage: profile?.profileImage || '',
  }), []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const profile = await refreshProfile();
        if (mounted) populate(profile);
      } catch (e: any) {
        if (mounted) {
          populate(authService.getUser());
          setError(e?.message || 'Unable to load your profile. Check your connection and try again.');
        }
      }
      if (mounted) setLoading(false);
    };
    load();
    return () => { mounted = false; };
  }, [populate, refreshProfile]);

  const update = (key: keyof typeof form, value: string) => setForm(current => ({...current, [key]: value}));
  const save = async () => {
    const name = form.name.trim();
    const canEditEmail = user?.role === 'super_admin';
    const email = form.email.trim().toLowerCase();
    if (name.length < 2) return Alert.alert('Invalid name', 'Name must contain at least 2 characters.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return Alert.alert('Invalid email', 'Enter a valid email address.');
    if (form.dob && !/^\d{4}-\d{2}-\d{2}$/.test(form.dob)) return Alert.alert('Invalid date', 'Use YYYY-MM-DD for date of birth.');
    setSaving(true); setError('');
    try {
      const updated = await authService.updateProfile({name, ...(canEditEmail ? {email} : {}), phone:form.phone.trim(), address:form.address.trim(), dob:form.dob || undefined, gender:form.gender.trim()});
      populate(updated); await refreshProfile(); Alert.alert('Profile updated', 'Your profile information has been saved.');
    } catch (e:any) { setError(e?.message || 'Unable to update profile.'); }
    finally { setSaving(false); }
  };

  const chooseProfileImage = async () => {
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo permission needed', 'Allow Floty to access photos so you can choose a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const image = result.assets[0];
    const type = image.mimeType || 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
      Alert.alert('Unsupported image', 'Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (image.fileSize && image.fileSize > 800 * 1024) {
      Alert.alert('Image is too large', 'Choose an image smaller than 800 KB.');
      return;
    }
    setSaving(true);
    try {
      const updated = await authService.uploadProfileImage({
        uri: image.uri,
        name: image.fileName || `profile-${Date.now()}.${type.split('/')[1]}`,
        type,
      });
      populate(updated);
      await refreshProfile();
      Alert.alert('Photo updated', 'Your new profile picture has been saved.');
    } catch (e: any) {
      setError(e?.message || 'Unable to upload your profile picture.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary}/><Text style={{color:colors.mutedForeground}}>Loading profile...</Text></View>;
  const initials = (form.name || user?.email || 'U').split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase();
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView style={[styles.container,{backgroundColor:colors.background}]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.avatarArea}>
        <TouchableOpacity onPress={chooseProfileImage} disabled={saving} accessibilityLabel="Change profile picture">
          {form.profileImage ? <Image source={{uri:form.profileImage}} style={styles.avatar}/> : <View style={styles.avatarFallback}><Text style={styles.initials}>{initials}</Text></View>}
          <View style={styles.cameraBadge}><Ionicons name="camera" size={18} color="#fff"/></View>
        </TouchableOpacity>
        <Text style={[styles.photoHint,{color:colors.mutedForeground}]}>Tap photo to change · JPG, PNG or WebP · max 800 KB</Text>
        <Text style={[styles.name,{color:colors.foreground}]}>{form.name || 'Your profile'}</Text>
        <View style={styles.roleBadge}><Text style={styles.roleText}>{String(user?.role || '').replace('_',' ').toUpperCase()}</Text></View>
      </View>
      {!!error && <View style={styles.error}><Ionicons name="alert-circle" size={20} color="#dc2626"/><Text style={styles.errorText}>{error}</Text></View>}
      <View style={[styles.card,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <Text style={[styles.sectionTitle,{color:colors.foreground}]}>Personal information</Text>
        <Field label="Full name" value={form.name} onChangeText={(v:string)=>update('name',v)} icon="person-outline" colors={colors}/>
        <Field label={user?.role === 'super_admin' ? 'Email' : 'Email (managed by Super Admin)'} value={form.email} onChangeText={(v:string)=>update('email',v)} icon="mail-outline" keyboardType="email-address" autoCapitalize="none" editable={user?.role === 'super_admin'} colors={colors}/>
        <Field label="Phone" value={form.phone} onChangeText={(v:string)=>update('phone',v)} icon="call-outline" keyboardType="phone-pad" colors={colors}/>
        <Field label="Address" value={form.address} onChangeText={(v:string)=>update('address',v)} icon="location-outline" colors={colors}/>
        <Field label="Date of birth" value={form.dob} onChangeText={(v:string)=>update('dob',v)} icon="calendar-outline" placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" colors={colors}/>
        <Field label="Gender" value={form.gender} onChangeText={(v:string)=>update('gender',v)} icon="people-outline" placeholder="Optional" colors={colors}/>
      </View>
      <TouchableOpacity disabled={saving} style={[styles.saveButton,saving && styles.disabled]} onPress={save}>
        {saving ? <ActivityIndicator color="#fff"/> : <><Ionicons name="save-outline" size={20} color="#fff"/><Text style={styles.saveText}>Save Changes</Text></>}
      </TouchableOpacity>
    </ScrollView>
  </KeyboardAvoidingView>;
};

const Field=({label,icon,colors,...props}:any)=><View style={styles.field}><Text style={[styles.label,{color:colors.foreground}]}>{label}</Text><View style={[styles.inputWrap,{borderColor:colors.border,backgroundColor:colors.background}]}><Ionicons name={icon} size={19} color={colors.mutedForeground}/><TextInput {...props} style={[styles.input,{color:colors.foreground}]} placeholderTextColor={colors.mutedForeground}/></View></View>;
const styles=StyleSheet.create({container:{flex:1},content:{padding:16,paddingBottom:110},center:{flex:1,alignItems:'center',justifyContent:'center',gap:12},avatarArea:{alignItems:'center',paddingVertical:18},avatar:{width:92,height:92,borderRadius:46},avatarFallback:{width:92,height:92,borderRadius:46,backgroundColor:'#911403',alignItems:'center',justifyContent:'center'},cameraBadge:{position:'absolute',right:-2,bottom:-2,width:30,height:30,borderRadius:15,backgroundColor:'#911403',alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#fff'},photoHint:{fontSize:11,marginTop:10},initials:{fontSize:30,fontWeight:'800',color:'#fff'},name:{fontSize:22,fontWeight:'800',marginTop:10},roleBadge:{backgroundColor:'#91140318',paddingHorizontal:10,paddingVertical:5,borderRadius:12,marginTop:6},roleText:{color:'#911403',fontSize:11,fontWeight:'800'},card:{borderWidth:1,borderRadius:15,padding:16},sectionTitle:{fontSize:18,fontWeight:'700',marginBottom:14},field:{marginBottom:15},label:{fontSize:13,fontWeight:'600',marginBottom:7},inputWrap:{height:50,borderWidth:1,borderRadius:10,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:9},input:{flex:1,fontSize:15},saveButton:{height:52,borderRadius:11,backgroundColor:'#911403',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,marginTop:16},saveText:{color:'#fff',fontSize:16,fontWeight:'700'},disabled:{opacity:.65},error:{flexDirection:'row',gap:8,backgroundColor:'#fef2f2',padding:12,borderRadius:10,marginBottom:12},errorText:{color:'#991b1b',flex:1}});
export default ProfileScreen;
