import { useRef, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Dimensions, TouchableWithoutFeedback,
  Platform, ScrollView
} from 'react-native';
import { useProfile } from '../hooks/useProfile';

const SCREEN_WIDTH = Dimensions.get('window').width;
const MENU_WIDTH = SCREEN_WIDTH * 0.78;

const MENU_SECTIONS = [
  {
    title: 'Places',
    items: [
      { icon: '🏠', label: 'Add home address', key: 'home' },
      { icon: '💼', label: 'Add work address', key: 'work' },
      { icon: '➕', label: 'Add a place', key: 'place' },
    ],
  },
  {
    title: 'Settings',
    items: [
      { icon: '🌐', label: 'Language', key: 'language', value: 'English' },
      { icon: '🔔', label: 'Communication preferences', key: 'communication' },
    ],
  },
  {
    title: 'Account',
    items: [
      { icon: '🛡️', label: 'Safety', key: 'safety' },
      { icon: '🔒', label: 'Privacy', key: 'privacy' },
    ],
  },
];

export default function SideMenu({ visible, onClose, navigation }) {
  const slideAnim = useRef(new Animated.Value(-MENU_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [rendered, setRendered] = useState(false);
  const { profile } = useProfile();

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -MENU_WIDTH,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setRendered(false));
    }
  }, [visible]);

  if (!rendered) return null;

  return (
    <View style={styles.overlay}>
      {/* Dark backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
      </TouchableWithoutFeedback>

      {/* Menu panel */}
      <Animated.View
        style={[styles.menu, { transform: [{ translateX: slideAnim }] }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Profile header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {profile?.full_name?.charAt(0).toUpperCase() || '?'}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {profile?.full_name || 'Ridaway User'}
              </Text>
              <Text style={styles.profileEmail}>
                {profile?.email || ''}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={() => { onClose(); navigation.navigate('Profile'); }}
            >
              <Text style={styles.editProfileText}>→</Text>
            </TouchableOpacity>
          </View>

          {/* Rating strip */}
          <View style={styles.ratingStrip}>
            <View style={styles.ratingItem}>
              <Text style={styles.ratingValue}>⭐ 5.0</Text>
              <Text style={styles.ratingLabel}>Your rating</Text>
            </View>
            <View style={styles.ratingDivider} />
            <View style={styles.ratingItem}>
              <Text style={styles.ratingValue}>0</Text>
              <Text style={styles.ratingLabel}>Total trips</Text>
            </View>
          </View>

          {/* Menu sections */}
          {MENU_SECTIONS.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <View style={styles.sectionCard}>
                {section.items.map((item, index) => (
                  <View key={item.key}>
                    <TouchableOpacity style={styles.menuItem}>
                      <Text style={styles.menuIcon}>{item.icon}</Text>
                      <Text style={styles.menuLabel}>{item.label}</Text>
                      <View style={styles.menuRight}>
                        {item.value && (
                          <Text style={styles.menuValue}>{item.value}</Text>
                        )}
                        <Text style={styles.menuArrow}>›</Text>
                      </View>
                    </TouchableOpacity>
                    {index < section.items.length - 1 && (
                      <View style={styles.itemDivider} />
                    )}
                  </View>
                ))}
              </View>
            </View>
          ))}

          <Text style={styles.version}>Ridaway v1.0.0</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  menu: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: MENU_WIDTH,
    backgroundColor: '#0f0f0f',
    borderRightWidth: 1,
    borderRightColor: '#2a2a2a',
  },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 40,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f0f0f',
  },
  profileInfo: { flex: 1 },
  profileName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  profileEmail: {
    color: '#666',
    fontSize: 12,
    marginTop: 2,
  },
  editProfileBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  editProfileText: {
    color: '#FFD700',
    fontSize: 16,
  },
  ratingStrip: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  ratingItem: {
    flex: 1,
    alignItems: 'center',
  },
  ratingValue: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '700',
  },
  ratingLabel: {
    color: '#666',
    fontSize: 11,
    marginTop: 2,
  },
  ratingDivider: {
    width: 1,
    backgroundColor: '#2a2a2a',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#666',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuIcon: { fontSize: 18 },
  menuLabel: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuValue: {
    color: '#666',
    fontSize: 13,
  },
  menuArrow: {
    color: '#444',
    fontSize: 20,
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#2a2a2a',
    marginHorizontal: 14,
  },
  version: {
    color: '#333',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});