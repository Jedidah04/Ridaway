import { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Platform, Animated, Alert
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function DriverMatching({ rideDetails, onCancel, onDriverFound }) {
  const [phase, setPhase] = useState('searching'); // searching | found
  const [driver, setDriver] = useState(null);
  const [rideStatus, setRideStatus] = useState('accepted'); // accepted | arrived | in_progress
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Pulse animation for searching state
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Listen for ride status changes via Supabase realtime
  useEffect(() => {
    if (!rideDetails?.rideId) return;

    const subscription = supabase
      .channel(`ride-${rideDetails.rideId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rides',
          filter: `id=eq.${rideDetails.rideId}`,
        },
        async (payload) => {
          const updatedRide = payload.new;

          // Driver accepted the ride
          if (updatedRide.status === 'accepted' && updatedRide.driver_id) {
            const { data: driverData } = await supabase
              .from('drivers')
              .select('*')
              .eq('id', updatedRide.driver_id)
              .single();

            if (driverData) {
              setDriver(driverData);
              setRideStatus('accepted');
              setPhase('found');
              Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
              }).start();
              onDriverFound && onDriverFound(driverData);
            }
          }

          // Driver has arrived at pickup
          if (updatedRide.status === 'arrived') {
            setRideStatus('arrived');
          }

          // Ride is in progress — passenger picked up
          if (updatedRide.status === 'in_progress') {
            setRideStatus('in_progress');
          }

          // Ride cancelled
          if (updatedRide.status === 'cancelled') {
            Alert.alert('Ride Cancelled', 'Your ride was cancelled. Please try again.');
            onCancel();
          }
        }
      )
      .subscribe();

    return () => supabase.removeChannel(subscription);
  }, [rideDetails?.rideId]);

  const handleCancel = () => {
    Alert.alert('Cancel Ride', 'Are you sure you want to cancel?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          if (rideDetails?.rideId) {
            await supabase
              .from('rides')
              .update({ status: 'cancelled' })
              .eq('id', rideDetails.rideId);
          }
          onCancel();
        }
      }
    ]);
  };

  // Helper: status label, color and message based on rideStatus
  const getStatusInfo = () => {
    switch (rideStatus) {
      case 'arrived':
        return {
          dot: '#FFD700',
          label: 'Driver has arrived',
          sub: 'Your driver is waiting at the pickup point',
          badge: '📍 Arrived',
          badgeColor: '#1a3a00',
          badgeBorder: '#FFD700',
          badgeText: '#FFD700',
        };
      case 'in_progress':
        return {
          dot: '#4CAF50',
          label: 'On the way to dropoff',
          sub: 'Sit back and enjoy the ride!',
          badge: '🚗 In Progress',
          badgeColor: '#1a3a1a',
          badgeBorder: '#4CAF50',
          badgeText: '#4CAF50',
        };
      default: // accepted
        return {
          dot: '#4CAF50',
          label: 'Driver is on the way to pick you up',
          sub: 'Your driver is heading to your location',
          badge: '✓ Driver Found',
          badgeColor: '#1a3a1a',
          badgeBorder: '#2a5a2a',
          badgeText: '#4CAF50',
        };
    }
  };

  // ─── Searching phase ──────────────────────────────────────────────────────
  if (phase === 'searching') {
    return (
      <View style={styles.sheet}>
        <View style={styles.searchingContainer}>
          <Animated.View
            style={[styles.pulseRing, { transform: [{ scale: pulseAnim }] }]}
          />
          <View style={styles.pulseCenter}>
            <Text style={styles.pulseEmoji}>
              {rideDetails?.rideType?.id === 'ridaway_pool' ? '👥' : '🚗'}
            </Text>
          </View>
        </View>

        <Text style={styles.searchingTitle}>
          Finding your {rideDetails?.rideType?.name}...
        </Text>
        <Text style={styles.searchingSub}>
          {rideDetails?.rideType?.id === 'ridaway_pool'
            ? 'Matching you with others going your way'
            : 'Looking for the nearest driver'}
        </Text>

        <View style={styles.tripInfo}>
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>Distance</Text>
            <Text style={styles.tripInfoValue}>
              {rideDetails?.distanceKm?.toFixed(1)} km
            </Text>
          </View>
          <View style={styles.tripInfoDivider} />
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>Ride Type</Text>
            <Text style={styles.tripInfoValue}>
              {rideDetails?.rideType?.id === 'ridaway_pool' ? '💚 Shared' : '⭐ Solo'}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Request</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Driver found phase ───────────────────────────────────────────────────
  const statusInfo = getStatusInfo();

  return (
    <Animated.View style={[styles.sheet, { opacity: fadeAnim }]}>
      {/* Header */}
      <View style={styles.foundHeader}>
        <View style={[styles.foundBadge, {
          backgroundColor: statusInfo.badgeColor,
          borderColor: statusInfo.badgeBorder,
        }]}>
          <Text style={[styles.foundBadgeText, { color: statusInfo.badgeText }]}>
            {statusInfo.badge}
          </Text>
        </View>
        <Text style={styles.etaText}>
          {rideStatus === 'arrived' ? '📍 At pickup' :
           rideStatus === 'in_progress' ? '🏁 Heading to dropoff' :
           'On the way 🚗'}
        </Text>
      </View>

      {/* Driver info */}
      <View style={styles.driverCard}>
        <View style={styles.driverAvatar}>
          <Text style={styles.driverAvatarText}>
            {driver?.full_name?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>
        <View style={styles.driverInfo}>
          <Text style={styles.driverName}>{driver?.full_name}</Text>
          <View style={styles.driverMeta}>
            <Text style={styles.driverRating}>⭐ {driver?.rating?.toFixed(1) || '5.0'}</Text>
            <Text style={styles.driverTrips}> · {driver?.total_trips || 0} trips</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.callBtn}>
          <Text style={styles.callBtnText}>📞</Text>
        </TouchableOpacity>
      </View>

      {/* Car info */}
      <View style={styles.carCard}>
        <Text style={styles.carEmoji}>🚗</Text>
        <View style={styles.carInfo}>
          <Text style={styles.carName}>{driver?.car_model}</Text>
          <Text style={styles.carDetails}>
            {driver?.car_color} · {driver?.plate_number}
          </Text>
        </View>
      </View>

      {/* Live status row */}
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: statusInfo.dot }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.statusText, { color: statusInfo.dot }]}>
            {statusInfo.label}
          </Text>
          <Text style={styles.statusSub}>{statusInfo.sub}</Text>
        </View>
      </View>

      {/* Cancel — hide once ride is in progress */}
      {rideStatus !== 'in_progress' && (
        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Ride</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0f0f0f',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderTopWidth: 1,
    borderColor: '#2a2a2a',
  },

  // Searching
  searchingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 100,
    marginBottom: 20,
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  pulseCenter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  pulseEmoji: { fontSize: 26 },
  searchingTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  searchingSub: {
    color: '#888',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 24,
  },
  tripInfo: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  tripInfoItem: { flex: 1, alignItems: 'center' },
  tripInfoDivider: { width: 1, backgroundColor: '#2a2a2a' },
  tripInfoLabel: { color: '#666', fontSize: 12, marginBottom: 4 },
  tripInfoValue: { color: '#fff', fontSize: 15, fontWeight: '600' },

  // Found
  foundHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  foundBadge: {
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  foundBadgeText: { fontSize: 13, fontWeight: '600' },
  etaText: { color: '#FFD700', fontSize: 14, fontWeight: '600' },

  // Driver card
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  driverAvatarText: { fontSize: 20, fontWeight: 'bold', color: '#0f0f0f' },
  driverInfo: { flex: 1 },
  driverName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  driverMeta: { flexDirection: 'row', marginTop: 4 },
  driverRating: { color: '#FFD700', fontSize: 13 },
  driverTrips: { color: '#888', fontSize: 13 },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1f1c00',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  callBtnText: { fontSize: 18 },

  // Car card
  carCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    gap: 14,
  },
  carEmoji: { fontSize: 32 },
  carInfo: { flex: 1 },
  carName: { color: '#fff', fontSize: 15, fontWeight: '600' },
  carDetails: { color: '#888', fontSize: 13, marginTop: 2 },

  // Status
  statusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 3,
  },
  statusText: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  statusSub: { color: '#666', fontSize: 12 },

  // Cancel
  cancelBtn: {
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  cancelText: { color: '#FFD700', fontWeight: 'bold', fontSize: 15 },
});