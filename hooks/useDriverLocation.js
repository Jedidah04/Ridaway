import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

/**
 * useDriverLocation
 *
 * Subscribes to realtime changes on the drivers table for a specific driver.
 * Returns the driver's latest { latitude, longitude, heading } whenever
 * Supabase broadcasts an UPDATE to that row.
 *
 * @param {string|null} driverId  - the driver's UUID from the rides table
 */
export function useDriverLocation(driverId) {
  const [driverLocation, setDriverLocation] = useState(null);

  useEffect(() => {
    if (!driverId) return;

    // 1. Fetch the driver's current position immediately (don't wait for first update)
    const fetchInitial = async () => {
      const { data, error } = await supabase
        .from('drivers')
        .select('current_lat, current_lng')
        .eq('id', driverId)
        .single();

      if (!error && data?.current_lat && data?.current_lng) {
        setDriverLocation({
          latitude: data.current_lat,
          longitude: data.current_lng,
          heading: null,
        });
      }
    };

    fetchInitial();

    // 2. Subscribe to realtime row-level updates on the drivers table
    const channel = supabase
      .channel(`driver-location-${driverId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'drivers',
          filter: `id=eq.${driverId}`,
        },
        (payload) => {
          const { current_lat, current_lng } = payload.new;
          if (current_lat && current_lng) {
            setDriverLocation({
              latitude: current_lat,
              longitude: current_lng,
              heading: null,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId]);

  return driverLocation;
}