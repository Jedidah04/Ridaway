import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useProfile } from '../hooks/useProfile';

export default function TopBar({ onProfile, onMenu }) {
  const { profile } = useProfile();

  return (
    <View style={styles.topBar}>
      <TouchableOpacity style={styles.menuBtn} onPress={onMenu}>
        <View style={styles.hamburger}>
          <View style={styles.hamburgerLine} />
          <View style={[styles.hamburgerLine, { width: 16 }]} />
          <View style={styles.hamburgerLine} />
        </View>
      </TouchableOpacity>
      <Text style={styles.logo}>Ridaway</Text>
      <TouchableOpacity style={styles.profileBtn} onPress={onProfile}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {profile?.full_name?.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 40,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(15,15,15,0.85)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  logo: { fontSize: 20, fontWeight: 'bold', color: '#FFD700' },
  menuBtn: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  hamburger: {
    gap: 4,
    alignItems: 'flex-start',
  },
  hamburgerLine: {
    width: 18,
    height: 2,
    backgroundColor: '#FFD700',
    borderRadius: 2,
  },
  profileBtn: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  avatarCircle: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#0f0f0f',
    fontWeight: 'bold',
    fontSize: 14,
  },
});