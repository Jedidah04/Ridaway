import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';

/**
 * useLocation
 *
 * @param {boolean} watch  - if true, continuously streams GPS updates (driver mode)
 *                           if false (default), one-time read (passenger mode)
 */
export function useLocation({ watch = false } = {}) {
  const [location, setLocation] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const watcherRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        return;
      }

      if (watch) {
        // Continuous updates — used by the driver app
        watcherRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 3000,   // every 3 seconds
            distanceInterval: 10, // or every 10 metres, whichever comes first
          },
          (loc) => {
            if (!cancelled) {
              setLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                heading: loc.coords.heading,
              });
            }
          }
        );
      } else {
        // One-time read with reverse geocode — used by the passenger app
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        const geocode = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        const place = geocode[0];
        const address = place
          ? `${place.street || ''} ${place.city || ''}`.trim()
          : 'Current Location';

        if (!cancelled) {
          setLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            address,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
      // Stop the GPS watcher when the component unmounts
      if (watcherRef.current) {
        watcherRef.current.remove();
        watcherRef.current = null;
      }
    };
  }, [watch]);

  return { location, permissionDenied };
}