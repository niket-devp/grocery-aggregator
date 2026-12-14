const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

/**
 * Resolves the user's current coordinates via the browser Geolocation API
 * and reverse-geocodes pincode, city, state, and country using OpenStreetMap Nominatim.
 */
export async function reverseGeocodeCoordinates(lat, lon) {
  const url = `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&addressdetails=1`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch address details from Nominatim.');
  }

  const data = await response.json();
  const addr = data?.address || {};
  const rawPostcode = String(addr.postcode || '');
  const normalizedPincode = rawPostcode.replace(/\D/g, '').slice(0, 6);

  return {
    pincode: normalizedPincode || rawPostcode,
    city: addr.city || addr.town || addr.village || addr.county || '',
    state: addr.state || '',
    country: addr.country || '',
    suburb: addr.suburb || addr.neighbourhood || addr.road || '',
    displayName: data?.display_name || '',
    latitude: lat,
    longitude: lon,
  };
}

export function detectCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          const details = await reverseGeocodeCoordinates(lat, lon);
          resolve(details);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Unable to detect address.'));
        }
      },
      (geoError) => {
        if (geoError?.code === 1) {
          reject(new Error('Location permission denied. Enter pincode manually.'));
          return;
        }
        reject(new Error(geoError?.message || 'Unable to retrieve your current position.'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}
