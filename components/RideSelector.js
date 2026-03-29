import { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Platform
} from 'react-native';

const RIDE_TYPES = [
  {
    id: 'ridaway_x',
    name: 'Ridaway X',
    description: 'Affordable, everyday rides',
    emoji: '🚗',
    seats: 4,
    baseFare: 2.5,
    perKm: 1.2,
  },
  {
    id: 'ridaway_pool',
    name: 'Ridaway Pool',
    description: 'Share your ride, split the cost',
    emoji: '👥',
    seats: 3,
    baseFare: 1.5,
    perKm: 0.8,
  },
];

function calculateFare(type, distanceKm) {
  const min = (type.baseFare + type.perKm * distanceKm * 0.9).toFixed(2);
  const max = (type.baseFare + type.perKm * distanceKm * 1.1).toFixed(2);
  return `$${min} - $${max}`;
}

function estimateETA(distanceKm) {
  const minutes = Math.round((distanceKm / 30) * 60);
  return minutes < 2 ? '1 min' : `${minutes} mins`;
}

function getDistanceKm(pickup, dropoff) {
  if (!pickup || !dropoff) return 5;
  const R = 6371;
  const dLat = ((dropoff.latitude - pickup.latitude) * Math.PI) / 180;
  const dLon = ((dropoff.longitude - pickup.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((pickup.latitude * Math.PI) / 180) *
    Math.cos((dropoff.latitude * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function RideSelector({ pickup, dropoff, onConfirm, onCancel }) {
  const [selected, setSelected] = useState('ridaway_x');
  const distanceKm = getDistanceKm(pickup, dropoff);

  const handleConfirm = () => {
    const rideType = RIDE_TYPES.find(r => r.id === selected);
    onConfirm({ rideType, distanceKm });
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Choose a ride</Text>
          <Text style={styles.distance}>
            📍 {distanceKm.toFixed(1)} km away
          </Text>
        </View>
        <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>✕</Text>
        </TouchableOpacity>
      </View>

      {RIDE_TYPES.map((type) => {
        const isSelected = selected === type.id;
        const fare = calculateFare(type, distanceKm);
        const eta = estimateETA(distanceKm);

        return (
          <TouchableOpacity
            key={type.id}
            style={[styles.rideOption, isSelected && styles.rideOptionSelected]}
            onPress={() => setSelected(type.id)}
            activeOpacity={0.8}
          >
            <View style={styles.rideLeft}>
              <Text style={styles.rideEmoji}>{type.emoji}</Text>
              <View>
                <Text style={styles.rideName}>{type.name}</Text>
                <Text style={styles.rideDesc}>{type.description}</Text>
                <Text style={styles.rideSeats}>👤 {type.seats} seats · {eta}</Text>
              </View>
            </View>
            <View style={styles.rideRight}>
              <Text style={styles.rideFare}>{fare}</Text>
              {isSelected && <View style={styles.selectedDot} />}
            </View>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
        <Text style={styles.confirmText}>
          Request {RIDE_TYPES.find(r => r.id === selected)?.name}
        </Text>
      </TouchableOpacity>
    </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  distance: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
  },
  cancelBtn: {
    backgroundColor: '#1a1a1a',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cancelText: {
    color: '#aaa',
    fontSize: 14,
  },
  rideOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#1a1a1a',
  },
  rideOptionSelected: {
    borderColor: '#FFD700',
    backgroundColor: '#1f1c00',
  },
  rideLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rideEmoji: { fontSize: 32 },
  rideName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  rideDesc: {
    color: '#888',
    fontSize: 13,
    marginTop: 2,
  },
  rideSeats: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  rideRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  rideFare: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: '700',
  },
  selectedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFD700',
  },
  confirmBtn: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  confirmText: {
    color: '#0f0f0f',
    fontWeight: 'bold',
    fontSize: 16,
  },
});