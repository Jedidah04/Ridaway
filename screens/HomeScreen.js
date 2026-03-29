import { useRef, useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, StatusBar, StyleSheet, Platform } from 'react-native';
import MapView, { PROVIDER_GOOGLE, Polyline, Marker } from 'react-native-maps';
import { useLocation } from '../hooks/useLocation';
import { useDriverLocation } from '../hooks/useDriverLocation';
import { DARK_MAP_STYLE } from '../constants/mapStyle';
import { supabase } from '../lib/supabase';
import MapMarker from '../components/MapMarker';
import TopBar from '../components/TopBar';
import BookingSheet from '../components/BookingSheet';
import RideSelector from '../components/RideSelector';
import DriverMatching from '../components/DriverMatching';
import SideMenu from '../components/SideMenu';

const GOOGLE_API_KEY = 'AIzaSyCt4jhAP_jXEIqZWA6JjPXfIKejAsl3fYQ';

function decodePolyline(encoded) {
  let index = 0;
  const result = [];
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let shift = 0;
    let result_val = 0;
    let b;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result_val |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result_val & 1 ? ~(result_val >> 1) : result_val >> 1;
    lat += dlat;
    shift = 0;
    result_val = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result_val |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result_val & 1 ? ~(result_val >> 1) : result_val >> 1;
    lng += dlng;
    result.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return result;
}

export default function HomeScreen({ navigation }) {
  const mapRef = useRef(null);
  const { location, permissionDenied } = useLocation();

  const [rideConfirmed, setRideConfirmed] = useState(false);
  const [dropoffCoords, setDropoffCoords] = useState(null);
  const [rideDetails, setRideDetails] = useState(null);
  const [bookingData, setBookingData] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [routeCoords, setRouteCoords] = useState([]);
  const [assignedDriverId, setAssignedDriverId] = useState(null);

  // Live driver location — only active once a driver is assigned
  const driverLocation = useDriverLocation(assignedDriverId);

  // When driver location updates, update the route polyline
  // to show the remaining path from driver → dropoff
  useEffect(() => {
    if (!driverLocation || !dropoffCoords) return;
    fetchRoute(driverLocation, dropoffCoords);
  }, [driverLocation]);

  // Move map camera to show both driver and passenger when driver appears
  useEffect(() => {
    if (!driverLocation || !location || !mapRef.current) return;
    mapRef.current.fitToCoordinates(
      [
        { latitude: driverLocation.latitude, longitude: driverLocation.longitude },
        { latitude: location.latitude, longitude: location.longitude },
      ],
      { edgePadding: { top: 120, right: 60, bottom: 380, left: 60 }, animated: true }
    );
  }, [driverLocation?.latitude, driverLocation?.longitude]);

  const handleCenterOnMe = () => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 800);
    }
  };

  const fetchRoute = async (origin, destination) => {
    try {
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&key=${GOOGLE_API_KEY}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.routes.length > 0) {
        const points = decodePolyline(data.routes[0].overview_polyline.points);
        setRouteCoords(points);
      }
    } catch (e) {
      console.error('Route fetch error:', e);
    }
  };

  const handleConfirmRide = ({ pickup, dropoff }) => {
    setDropoffCoords(dropoff);
    setBookingData({ pickup, dropoff });
    setRideConfirmed(true);
    fetchRoute(pickup, dropoff);

    if (mapRef.current && pickup && dropoff) {
      mapRef.current.fitToCoordinates(
        [
          { latitude: pickup.latitude, longitude: pickup.longitude },
          { latitude: dropoff.latitude, longitude: dropoff.longitude },
        ],
        { edgePadding: { top: 100, right: 50, bottom: 350, left: 50 }, animated: true }
      );
    }
  };

  const saveRide = async ({ pickup, dropoff, rideType, distanceKm, fareMin, fareMax }) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('rides')
        .insert({
          passenger_id: user.id,
          ride_type: rideType.id,
          status: 'requested',
          pickup_address: pickup.address,
          pickup_lat: pickup.latitude,
          pickup_lng: pickup.longitude,
          dropoff_address: dropoff.address,
          dropoff_lat: dropoff.latitude,
          dropoff_lng: dropoff.longitude,
          fare_min: fareMin,
          fare_max: fareMax,
          distance_km: distanceKm,
        })
        .select()
        .single();

      if (error) throw error;
      console.log('Ride saved:', data.id);
      return data;
    } catch (e) {
      console.error('Save ride error:', e);
      return null;
    }
  };

  const handleRideConfirm = async ({ rideType, distanceKm }) => {
    const fareMin = (rideType.baseFare + rideType.perKm * distanceKm * 0.9).toFixed(2);
    const fareMax = (rideType.baseFare + rideType.perKm * distanceKm * 1.1).toFixed(2);

    const ride = await saveRide({
      pickup: bookingData.pickup,
      dropoff: bookingData.dropoff,
      rideType,
      distanceKm,
      fareMin,
      fareMax,
    });

    setRideDetails({ rideType, distanceKm, rideId: ride?.id });
    console.log('Ride requested:', rideType.name);
  };

  const handleDriverFound = (driver) => {
    // Start tracking this driver's live location
    setAssignedDriverId(driver.id);
    console.log('Driver assigned, tracking:', driver.id);
  };

  const handleCancelRide = () => {
    setRideConfirmed(false);
    setDropoffCoords(null);
    setBookingData(null);
    setRideDetails(null);
    setRouteCoords([]);
    setAssignedDriverId(null);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {location ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          customMapStyle={DARK_MAP_STYLE}
          initialRegion={{
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={true}
          showsMyLocationButton={false}
          showsCompass={false}
        >
          {/* Passenger location marker */}
          <MapMarker location={location} />

          {/* Dropoff marker */}
          {dropoffCoords && (
            <MapMarker location={dropoffCoords} isDropoff />
          )}

          {/* Live driver marker — appears once driver is assigned */}
          {driverLocation && (
            <Marker
              coordinate={{
                latitude: driverLocation.latitude,
                longitude: driverLocation.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View style={styles.driverMarker}>
                <Text style={styles.driverMarkerText}>🚗</Text>
              </View>
            </Marker>
          )}

          {/* Route polyline */}
          {routeCoords.length > 0 && (
            <Polyline
              coordinates={routeCoords}
              strokeColor="#FFD700"
              strokeWidth={4}
            />
          )}
        </MapView>
      ) : (
        <View style={styles.mapLoading}>
          <Text style={styles.mapLoadingText}>📍 Getting your location...</Text>
        </View>
      )}

      <TopBar
        onProfile={() => navigation.navigate('Profile')}
        onMenu={() => setMenuOpen(true)}
      />

      {permissionDenied && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>📍 Location access denied — enable it in Settings</Text>
        </View>
      )}

      <TouchableOpacity style={styles.locBtn} onPress={handleCenterOnMe}>
        <Text style={styles.locBtnText}>◎</Text>
      </TouchableOpacity>

      {!rideConfirmed && (
        <BookingSheet
          pickupLocation={location}
          onConfirm={handleConfirmRide}
        />
      )}

      {rideConfirmed && !rideDetails && (
        <RideSelector
          pickup={bookingData?.pickup}
          dropoff={bookingData?.dropoff}
          onConfirm={handleRideConfirm}
          onCancel={handleCancelRide}
        />
      )}

      {rideConfirmed && rideDetails && (
        <DriverMatching
          rideDetails={rideDetails}
          onCancel={handleCancelRide}
          onDriverFound={handleDriverFound}
        />
      )}

      <SideMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  map: { ...StyleSheet.absoluteFillObject },
  mapLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0f0f',
  },
  mapLoadingText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '600',
  },
  banner: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 120 : 104,
    left: 16,
    right: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  bannerText: { color: '#FFD700', fontSize: 13, textAlign: 'center' },
  locBtn: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 310 : 290,
    right: 20,
    backgroundColor: '#FFD700',
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFD700',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  locBtnText: { fontSize: 24, color: '#0f0f0f' },
  driverMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  driverMarkerText: { fontSize: 22 },
});