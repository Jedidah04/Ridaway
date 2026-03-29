import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert, TextInput,
  ActivityIndicator
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useProfile } from '../hooks/useProfile';

export default function ProfileScreen({ navigation }) {
  const { profile, loading, updateProfile } = useProfile();
  const [editing, setEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedPhone, setEditedPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const handleEdit = () => {
    setEditedName(profile?.full_name || '');
    setEditedPhone(profile?.phone || '');
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const success = await updateProfile({
      full_name: editedName,
      phone: editedPhone,
    });
    setSaving(false);
    if (success) {
      setEditing(false);
    } else {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          navigation.replace('Login');
        }
      }
    ]);
  };

  const getInitial = () => {
    if (profile?.full_name) return profile.full_name.charAt(0).toUpperCase();
    if (profile?.email) return profile.email.charAt(0).toUpperCase();
    return '?';
  };

  const getMemberSince = () => {
    if (!profile?.created_at) return '';
    const date = new Date(profile.created_at);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FFD700" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={editing ? handleSave : handleEdit}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#0f0f0f" size="small" />
            : <Text style={styles.editBtnText}>{editing ? 'Save' : 'Edit'}</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitial()}</Text>
          </View>
          {editing && (
            <TouchableOpacity style={styles.changePhotoBtn}>
              <Text style={styles.changePhotoText}>Change Photo</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.memberSince}>
            Member since {getMemberSince()}
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>⭐ 5.0</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Total Trips</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>✓</Text>
            <Text style={styles.statLabel}>Verified</Text>
          </View>
        </View>

        {/* Personal Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Info</Text>
          <View style={styles.infoCard}>

            {/* Name */}
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Text style={styles.infoIcon}>👤</Text>
                <View>
                  <Text style={styles.infoLabel}>Full Name</Text>
                  {editing ? (
                    <TextInput
                      style={styles.infoInput}
                      value={editedName}
                      onChangeText={setEditedName}
                      placeholderTextColor="#666"
                      placeholder="Enter your name"
                    />
                  ) : (
                    <Text style={styles.infoValue}>
                      {profile?.full_name || 'Not set'}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            <View style={styles.infoDivider} />

            {/* Email */}
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Text style={styles.infoIcon}>✉️</Text>
                <View>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{profile?.email || 'Not set'}</Text>
                </View>
              </View>
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            </View>

            <View style={styles.infoDivider} />

            {/* Phone */}
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Text style={styles.infoIcon}>📞</Text>
                <View>
                  <Text style={styles.infoLabel}>Phone</Text>
                  {editing ? (
                    <TextInput
                      style={styles.infoInput}
                      value={editedPhone}
                      onChangeText={setEditedPhone}
                      placeholderTextColor="#666"
                      placeholder="Enter your phone"
                      keyboardType="phone-pad"
                    />
                  ) : (
                    <Text style={styles.infoValue}>
                      {profile?.phone || 'Not set'}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            <View style={styles.infoDivider} />

            {/* Role */}
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Text style={styles.infoIcon}>🎭</Text>
                <View>
                  <Text style={styles.infoLabel}>Role</Text>
                  <Text style={styles.infoValue}>
                    {profile?.role === 'driver' ? '🚗 Driver' : '👤 Passenger'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.infoCard}>
            <TouchableOpacity style={styles.menuRow}>
              <Text style={styles.infoIcon}>🚗</Text>
              <Text style={styles.menuText}>Ride History</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.menuRow}>
              <Text style={styles.infoIcon}>💳</Text>
              <Text style={styles.menuText}>Payment Methods</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.menuRow}>
              <Text style={styles.infoIcon}>🔔</Text>
              <Text style={styles.menuText}>Notifications</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.menuRow}>
              <Text style={styles.infoIcon}>🔒</Text>
              <Text style={styles.menuText}>Privacy & Security</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.menuRow}>
              <Text style={styles.infoIcon}>❓</Text>
              <Text style={styles.menuText}>Help & Support</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Ridaway v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  editBtn: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    minWidth: 60,
    alignItems: 'center',
  },
  editBtnText: {
    color: '#0f0f0f',
    fontWeight: 'bold',
    fontSize: 13,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  avatar: {
    width: 90, height: 90,
    borderRadius: 45,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#0f0f0f',
  },
  changePhotoBtn: { marginBottom: 8 },
  changePhotoText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '600',
  },
  memberSince: { color: '#666', fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: { color: '#888', fontSize: 12 },
  statDivider: { width: 1, backgroundColor: '#2a2a2a' },
  section: { marginHorizontal: 20, marginBottom: 24 },
  sectionTitle: {
    color: '#888',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  infoIcon: { fontSize: 20 },
  infoLabel: { color: '#666', fontSize: 12, marginBottom: 2 },
  infoValue: { color: '#fff', fontSize: 15 },
  infoInput: {
    color: '#FFD700',
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#FFD700',
    minWidth: 180,
    paddingVertical: 2,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#2a2a2a',
    marginHorizontal: 16,
  },
  verifiedBadge: {
    backgroundColor: '#1a3a1a',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#2a5a2a',
  },
  verifiedText: { color: '#4CAF50', fontSize: 11, fontWeight: '600' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  menuText: { color: '#fff', fontSize: 15, flex: 1 },
  menuArrow: { color: '#666', fontSize: 16 },
  logoutBtn: {
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#ff4444',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  logoutText: { color: '#ff4444', fontWeight: 'bold', fontSize: 15 },
  version: { color: '#333', fontSize: 12, textAlign: 'center' },
});