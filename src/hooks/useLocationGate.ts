import { useState, useEffect, useCallback } from 'react';

interface LocationData {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
  isWithinRange: boolean;
  lastUpdated: Date;
}

interface UseLocationGateReturn {
  locationData: LocationData | null;
  loading: boolean;
  error: string | null;
  refreshLocation: () => void;
  permissionGranted: boolean;
}

// Campus coordinates (example - replace with your actual campus coordinates)
const CAMPUS_COORDINATES = {
  lat: 28.451577,
  lng: 77.294777
};

const ALLOWED_RADIUS_METERS = 150;
const MAX_ACCURACY_METERS = 50;

// Haversine formula to calculate distance between two coordinates
const getDistanceMeters = (
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lng2 - lng1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
};

export const useLocationGate = (): UseLocationGateReturn => {
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const checkLocationPermission = useCallback(async (): Promise<boolean> => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return false;
    }

    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      const granted = permission.state === 'granted';
      setPermissionGranted(granted);
      return granted;
    } catch {
      // Fallback for browsers that don't support permissions API
      return true; // Assume we can try to get location
    }
  }, []);

  const fetchLocation = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const hasPermission = await checkLocationPermission();
      if (!hasPermission) {
        setError('Location permission denied');
        setLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const timestamp = position.timestamp;
          
          const distance = getDistanceMeters(
            latitude, longitude,
            CAMPUS_COORDINATES.lat, CAMPUS_COORDINATES.lng
          );

          const isWithinRange = distance <= ALLOWED_RADIUS_METERS && accuracy <= MAX_ACCURACY_METERS;

          setLocationData({
            lat: latitude,
            lng: longitude,
            accuracy,
            timestamp,
            isWithinRange,
            lastUpdated: new Date()
          });
          
          setPermissionGranted(true);
          setLoading(false);
        },
        (error) => {
          let errorMessage = 'Failed to get location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user';
              setPermissionGranted(false);
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          setError(errorMessage);
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000 // 1 minute cache
        }
      );
    } catch (err) {
      setError('Failed to access location services');
      setLoading(false);
    }
  }, [checkLocationPermission]);

  const refreshLocation = useCallback(() => {
    fetchLocation();
  }, [fetchLocation]);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  return {
    locationData,
    loading,
    error,
    refreshLocation,
    permissionGranted
  };
};