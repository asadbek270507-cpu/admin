import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { collection, getCountFromServer } from 'firebase/firestore';
import { firestore } from '../firebaseClient';

export default function AdminHome() {
  const [loading, setLoading] = useState(true);
  const [teachersCount, setTeachersCount] = useState(0);
  const [studentsCount, setStudentsCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const tSnap = await getCountFromServer(collection(firestore, 'teachers'));
        const sSnap = await getCountFromServer(collection(firestore, 'students'));
        if (mounted) {
          setTeachersCount(tSnap.data().count || 0);
          setStudentsCount(sSnap.data().count || 0);
        }
      } catch (e) {
        console.warn('Dashboard counts error:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <View style={[styles.center, { flex: 1 }]}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 8 }}>Yuklanmoqda...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Admin Dashboard</Text>
      <View style={styles.cards}>
        <View style={styles.card}>
          <Text style={styles.cardNumber}>{teachersCount}</Text>
          <Text style={styles.cardLabel}>Teachers</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardNumber}>{studentsCount}</Text>
          <Text style={styles.cardLabel}>Students</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  h1: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  cards: { flexDirection: 'row', gap: 12 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center' },
  cardNumber: { fontSize: 28, fontWeight: '800' },
  cardLabel: { marginTop: 4, color: '#4B5563' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
