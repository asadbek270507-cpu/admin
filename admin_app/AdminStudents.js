import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Alert, ActivityIndicator, StyleSheet, RefreshControl } from 'react-native';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '../firebaseClient';

export default function AdminStudents() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const [students, setStudents] = useState([]);
  const [busyUid, setBusyUid] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const functions = useMemo(() => getFunctions(app, 'us-central1'), []);
  const cfList    = useMemo(() => httpsCallable(functions, 'listStudents'), [functions]);
  const cfCreate  = useMemo(() => httpsCallable(functions, 'createStudent'), [functions]);
  const cfUpdate  = useMemo(() => httpsCallable(functions, 'updateStudent'), [functions]); // reset + active toggle + name
  const cfDelete  = useMemo(() => httpsCallable(functions, 'deleteStudent'), [functions]);

  const loadStudents = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await cfList({});
      if (res?.data?.ok) setStudents(res.data.items || []);
      else throw new Error('CF listStudents failed');
    } catch (e) {
      const msg = e?.message || 'Studentsni yuklashda xatolik';
      Alert.alert('Xatolik', msg.includes('functions/not-found') ? 'listStudents topilmadi (deploy/nom/regionni tekshiring)' : msg);
    } finally {
      setRefreshing(false);
    }
  }, [cfList]);

  useEffect(() => { loadStudents(); }, [loadStudents]);

  const onCreate = async () => {
    if (!email || !password) return Alert.alert('Xatolik', 'Email va parolni kiriting');
    setLoading(true);
    try {
      const res = await cfCreate({ email, password, displayName });
      if (res?.data?.ok) {
        Alert.alert('OK', 'Student account created');
        setEmail(''); setPassword(''); setDisplayName('');
        loadStudents();
      } else throw new Error('CF createStudent failed');
    } catch (e) {
      const msg = e?.message || 'CF xatolik';
      Alert.alert('CF error', msg.includes('functions/not-found') ? 'createStudent topilmadi (deploy/nom/region)' : msg);
    } finally { setLoading(false); }
  };

  const onReset = async (uid) => {
    const newPassword = Math.random().toString(36).slice(-10);
    setBusyUid(uid);
    try {
      const res = await cfUpdate({ uid, newPassword });
      if (res?.data?.ok) {
        Alert.alert('OK', `Parol yangilandi:\n${newPassword}`);
        loadStudents();
      } else throw new Error('CF updateStudent (reset) failed');
    } catch (e) {
      const msg = e?.message || 'CF xatolik';
      Alert.alert('CF error', msg.includes('functions/not-found') ? 'updateStudent topilmadi (deploy/nom/region)' : msg);
    } finally { setBusyUid(null); }
  };

  const onToggle = async (t) => {
    const uid = t.uid || t.id;
    setBusyUid(uid);
    try {
      const res = await cfUpdate({ uid, active: !t.active });
      if (!res?.data?.ok) throw new Error('CF updateStudent (status) failed');
      loadStudents();
    } catch (e) {
      const msg = e?.message || 'CF xatolik';
      Alert.alert('CF error', msg.includes('functions/not-found') ? 'updateStudent topilmadi (deploy/nom/region)' : msg);
    } finally { setBusyUid(null); }
  };

  const onDelete = async (t) => {
    const uid = t.uid || t.id;
    Alert.alert('O‘chirish', `${t.displayName || t.email} ni o‘chirasizmi?`, [
      { text: 'Bekor' },
      { text: 'Ha', style: 'destructive', onPress: async () => {
          setBusyUid(uid);
          try {
            const res = await cfDelete({ uid });
            if (!res?.data?.ok) throw new Error('CF deleteStudent failed');
            loadStudents();
          } catch (e) {
            const msg = e?.message || 'CF xatolik';
            Alert.alert('CF error', msg.includes('functions/not-found') ? 'deleteStudent topilmadi (deploy/nom/region)' : msg);
          } finally { setBusyUid(null); }
        }
      }
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{item.displayName || 'No name'}</Text>
        <Text style={styles.email}>{item.email}</Text>
        <Text style={styles.meta}>UID: {item.uid || item.id}</Text>
        <Text
          style={[
            styles.badge,
            { backgroundColor: item.active ? '#DEF7EC' : '#FDE2E1', color: item.active ? '#03543F' : '#9B1C1C' },
          ]}
        >
          {item.active ? 'Active' : 'Disabled'}
        </Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity disabled={busyUid === (item.uid || item.id)} onPress={() => onReset(item.uid || item.id)} style={styles.btn}>
          <Text style={styles.btnText}>{busyUid === (item.uid || item.id) ? '...' : 'Reset'}</Text>
        </TouchableOpacity>
        <TouchableOpacity disabled={busyUid === (item.uid || item.id)} onPress={() => onToggle(item)} style={styles.btn}>
          <Text style={styles.btnText}>{item.active ? 'Disable' : 'Enable'}</Text>
        </TouchableOpacity>
        <TouchableOpacity disabled={busyUid === (item.uid || item.id)} onPress={() => onDelete(item)} style={[styles.btn, styles.danger]}>
          <Text style={styles.btnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={styles.h1}>Students</Text>

      <View style={styles.form}>
        <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Full name (ixtiyoriy)" style={styles.input} autoCapitalize="words" />
        <TextInput value={email} onChangeText={setEmail} placeholder="email@student.com" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
        <TextInput value={password} onChangeText={setPassword} placeholder="Parol" style={styles.input} autoCapitalize="none" secureTextEntry />
        <TouchableOpacity onPress={onCreate} disabled={loading} style={styles.primary}>
          {loading ? <ActivityIndicator /> : <Text style={styles.primaryText}>Create student</Text>}
        </TouchableOpacity>
      </View>

      <FlatList
        data={students}
        keyExtractor={(it) => it.uid || it.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={{ paddingVertical: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadStudents} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  form: { backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 16, gap: 8 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  primary: { backgroundColor: '#0D47A1', padding: 12, borderRadius: 10, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' },
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  email: { color: '#4B5563', marginTop: 2 },
  meta: { color: '#6B7280', marginTop: 2, fontSize: 12 },
  badge: { marginTop: 6, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, fontSize: 12 },
  actions: { gap: 8 },
  btn: { backgroundColor: '#111827', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  btnText: { color: '#fff', fontWeight: '600' },
  danger: { backgroundColor: '#DC2626' },
});
