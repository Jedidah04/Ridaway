import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Platform, ActivityIndicator
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function RideHistoryScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('past');
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRides();
  }, []);

  const fetchRides = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('rides')
        .select('*')
        .eq('passenger_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRides(data || []);
    } catch (e) {
      console.error('Fetch rides error:', e);
    } finally {
      setLoading(false);
    }
  };

  const pastRides = rides.filter(r => ['completed', 'cancelled'].includes(r.status));
  const upcomingRides = rides.filter(r => ['requested', 'accepted', 'in_progress'].includes(r.status));

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    }) + ' · ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit'
    });
  };

  const getRideEmoji = (rideType) => {
    return rideType === 'ridaway_pool' ? '👥' : '🚗';
  };

  const getRideName = (rideType) => {
    return rideType === 'ridaway_pool' ? 'Ridaway Pool' : 'Ridaway X';
  };

  const renderRideCard = (ride) => (
    <TouchableOpacity key={ride.id} style={styles.rideCard} activeOpacity={0.8}>
      {/* Top row */}
      <View style={styles.rideTop}>
        <View style={styles.rideTypeRow}>
          <Text style={styles.rideEmoji}>{getRideEmoji(ride.ride_type)}</Text>
          <View>
            <Text style={styles.rideType}>{getRideName(ride.ride_type)}</Text>
            <Text style={styles.rideDate}>{formatDate(ride.created_at)}</Text>
          </View>
        </View>
        <View>
          <Text style={styles.rideFare}>
            ${ride.fare_min} - ${ride.fare_max}
          </Text>
          <View style={[
            styles.statusBadge,
            ride.status === 'cancelled' && styles.statusBadgeCancelled,
            ride.status === 'requested' && styles.statusBadgePending,
          ]}>
            <Text style={[
              styles.statusText,
              ride.status === 'cancelled' && styles.statusTextCancelled,
              ride.status === 'requested' && styles.statusTextPending,
            ]}>
              {ride.status === 'completed' && '✓ Completed'}
              {ride.status === 'cancelled' && '✕ Cancelled'}
              {ride.status === 'requested' && '⏳ Pending'}
              {ride.status === 'accepted' && '🚗 Accepted'}
              {ride.status === 'in_progress' && '🚀 In Progress'}
            </Text>
          </View>
        </View>
      </View>

      {/* Route */}
      <View style={styles.routeRow}>
        <View style={styles.routeDots}>
          <View style={styles.dotPickup} />
          <View style={styles.routeLine} />
          <View style={styles.dotDropoff} />
        </View>
        <View style={styles.routeAddresses}>
          <Text style={styles.routeAddress} numberOfLines={1}>
            {ride.pickup_address}
          </Text>
          <Text style={styles.routeAddress} numberOfLines={1}>
            {ride.dropoff_address}
          </Text>
        </View>
      </View>

      {/* Rebook button */}
      {ride.status === 'completed' && (
        <TouchableOpacity style={styles.rebookBtn}>
          <Text style={styles.rebookText}>Rebook</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rides</Text>
        <TouchableOpacity style={styles.infoBtn}>
          <Text style={styles.infoBtnText}>ⓘ</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}>
            Past
          </Text>
          {activeTab === 'past' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
            Upcoming
          </Text>
          {activeTab === 'upcoming' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#FFD700" size="large" />
        </View>
      ) : activeTab === 'past' ? (
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {pastRides.length > 0 ? (
            pastRides.map(renderRideCard)
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🚗</Text>
              <Text style={styles.emptyTitle}>No past rides yet</Text>
              <Text style={styles.emptySub}>
                Your completed rides will appear here
              </Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <View style={styles.upcomingContainer}>
          {upcomingRides.length > 0 ? (
            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {upcomingRides.map(renderRideCard)}
            </ScrollView>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🗓️</Text>
              <Text style={styles.emptyTitle}>No upcoming rides</Text>
              <Text style={styles.emptySub}>
                Schedule a ride in advance and we'll have a driver ready for you
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.scheduleBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.scheduleBtnText}>Schedule a ride</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  infoBtn: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  infoBtnText: { color: '#888', fontSize: 16 },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    paddingHorizontal: 20,
  },
  tab: {
    marginRight: 24,
    paddingBottom: 12,
    position: 'relative',
  },
  tabText: { color: '#666', fontSize: 15, fontWeight: '600' },
  tabTextActive: { color: '#FFD700' },
  tabIndicator: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 2,
    backgroundColor: '#FFD700',
    borderRadius: 2,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  rideCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  rideTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  rideTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rideEmoji: { fontSize: 28 },
  rideType: { color: '#fff', fontSize: 15, fontWeight: '700' },
  rideDate: { color: '#666', fontSize: 12, marginTop: 2 },
  rideFare: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 6,
  },
  statusBadge: {
    backgroundColor: '#1a3a1a',
    borderRadius: 20,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#2a5a2a',
  },
  statusBadgeCancelled: {
    backgroundColor: '#3a1a1a',
    borderColor: '#5a2a2a',
  },
  statusBadgePending: {
    backgroundColor: '#2a2a1a',
    borderColor: '#5a5a2a',
  },
  statusText: { color: '#4CAF50', fontSize: 11, fontWeight: '600' },
  statusTextCancelled: { color: '#ff4444' },
  statusTextPending: { color: '#FFD700' },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  routeDots: { alignItems: 'center', gap: 2 },
  dotPickup: {
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: '#FFD700',
  },
  routeLine: { width: 1, height: 20, backgroundColor: '#2a2a2a' },
  dotDropoff: {
    width: 10, height: 10,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  routeAddresses: { flex: 1, gap: 12 },
  routeAddress: { color: '#aaa', fontSize: 13 },
  rebookBtn: {
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  rebookText: { color: '#FFD700', fontWeight: '600', fontSize: 13 },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyEmoji: { fontSize: 60, marginBottom: 16 },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySub: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  upcomingContainer: { flex: 1 },
  scheduleBtn: {
    backgroundColor: '#FFD700',
    borderRadius: 16,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginBottom: Platform.OS === 'ios' ? 20 : 10,
    alignItems: 'center',
  },
  scheduleBtnText: {
    color: '#0f0f0f',
    fontWeight: 'bold',
    fontSize: 16,
  },
});