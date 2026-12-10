export const KAUNAS_CENTER = { lat: 54.8985, lng: 23.9036 };
export const APPROX_ZONE_RADIUS_METERS = 700;
export const PROXIMITY_TRANSITION_START_METERS = 800;
export const PROXIMITY_CLAMP_METERS = 50;

export function calculateDistanceMeters(a, b) {
  if (
    !a ||
    !b ||
    !Number.isFinite(a.lat) ||
    !Number.isFinite(a.lng) ||
    !Number.isFinite(b.lat) ||
    !Number.isFinite(b.lng)
  ) {
    return Infinity;
  }
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = Math.min(1, Math.max(0, sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng));
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getApproximateZoneCenter(locationId, exact) {
  const safeId = String(locationId || '');
  let hash = 0;
  for (let i = 0; i < safeId.length; i++) {
    hash = (hash * 31 + safeId.charCodeAt(i)) | 0;
  }
  const angleRad = ((Math.abs(hash) % 360) * Math.PI) / 180;
  const offsetMeters = 200 + (Math.abs(hash) % 120);
  const cosLat = Math.max(0.01, Math.cos((exact.lat * Math.PI) / 180));
  const latOffset = (offsetMeters * Math.cos(angleRad)) / 111320;
  const lngOffset = (offsetMeters * Math.sin(angleRad)) / (111320 * cosLat);

  return {
    lat: exact.lat + latOffset,
    lng: exact.lng + lngOffset,
  };
}

export function offsetCoordinatesByDistance(target, distanceMeters) {
  const angleRad = (42 * Math.PI) / 180;
  const cosLat = Math.max(0.01, Math.cos((target.lat * Math.PI) / 180));
  const latOffset = (distanceMeters * Math.cos(angleRad)) / 111320;
  const lngOffset = (distanceMeters * Math.sin(angleRad)) / (111320 * cosLat);

  return {
    lat: target.lat + latOffset,
    lng: target.lng + lngOffset,
  };
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((val) => val.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function getZoneVisualStyle(distanceMeters, isDark) {
  const calmColor = isDark ? [34, 197, 94] : [21, 128, 61];
  const warmAmber = [217, 119, 6];
  const hotRed = [220, 38, 38];

  if (distanceMeters <= PROXIMITY_CLAMP_METERS) {
    return {
      strokeColor: '#DC2626',
      fillColor: '#DC2626',
      fillOpacity: 0.3,
      weight: 3,
      heatLevel: 'hot',
    };
  }

  if (distanceMeters >= PROXIMITY_TRANSITION_START_METERS) {
    const hex = rgbToHex(calmColor[0], calmColor[1], calmColor[2]);
    return {
      strokeColor: hex,
      fillColor: hex,
      fillOpacity: 0.14,
      weight: 2,
      heatLevel: 'cold',
    };
  }

  const t =
    (PROXIMITY_TRANSITION_START_METERS - distanceMeters) /
    (PROXIMITY_TRANSITION_START_METERS - PROXIMITY_CLAMP_METERS);

  let rgb;
  if (t < 0.5) {
    const localT = t * 2;
    rgb = [
      lerp(calmColor[0], warmAmber[0], localT),
      lerp(calmColor[1], warmAmber[1], localT),
      lerp(calmColor[2], warmAmber[2], localT),
    ];
  } else {
    const localT = (t - 0.5) * 2;
    rgb = [
      lerp(warmAmber[0], hotRed[0], localT),
      lerp(warmAmber[1], hotRed[1], localT),
      lerp(warmAmber[2], hotRed[2], localT),
    ];
  }

  const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
  return {
    strokeColor: hex,
    fillColor: hex,
    fillOpacity: 0.15 + t * 0.12,
    weight: 2.2,
    heatLevel: t >= 0.5 ? 'warm' : 'approaching',
  };
}

export function compressImageFile(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nepavyko nuskaityti nuotraukos failo.'));
    reader.onabort = () => reject(new Error('Nuotraukos nuskaitymas nutrauktas.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Netinkamas paveikslėlio formatas.'));
      img.onload = () => {
        try {
          if (!img.width || !img.height) {
            reject(new Error('Tuščias arba netinkamas paveikslėlis.'));
            return;
          }
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Nepavyko paruošti vaizdo apdorojimo.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (!dataUrl || !dataUrl.startsWith('data:image/')) {
            reject(new Error('Nepavyko sukurti nuotraukos.'));
            return;
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Nepavyko apdoroti nuotraukos.'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
