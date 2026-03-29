import { View, StyleSheet } from 'react-native';
import { Marker } from 'react-native-maps';

export default function MapMarker({ location, isDropoff = false }) {
  if (!location) return null;

  return (
    <Marker
      coordinate={{ latitude: location.latitude, longitude: location.longitude }}
      title={isDropoff ? 'Dropoff' : 'You'}
    >
      <View style={[styles.markerOuter, isDropoff && styles.markerOuterDropoff]}>
        <View style={[styles.markerInner, isDropoff && styles.markerInnerDropoff]} />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  markerOuter: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    justifyContent: 'center', alignItems: 'center',
  },
  markerOuterDropoff: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  markerInner: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#FFD700',
  },
  markerInnerDropoff: {
    backgroundColor: '#fff',
    borderRadius: 2,
  },
});
