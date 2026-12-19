// Service types (data/pois.json "type") with a plain label and a small line icon (24 x 24 path).
// A type that is not listed here still shows, with a label made from its id and a plain dot.
const T = {
  cafe: ['Café', 'M4 8h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 9h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2'],
  restaurant: ['Restaurant', 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2 0-3 3-3 7h3'],
  hotel: ['Hotel', 'M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 9.5v.5'],
  guesthouse: ['Guesthouse', 'M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 9.5v.5'],
  'rental-motorbike': ['Motorbike rental', 'M5 17a3 3 0 1 0 0-.01M19 17a3 3 0 1 0 0-.01M5 17l4-6h6l4 6M12 11l-2-4h-2M15 11l1-3h2'],
  'rental-offroad': ['Off-road rental', 'M5 17a3 3 0 1 0 0-.01M19 17a3 3 0 1 0 0-.01M5 17l4-6h6l4 6M12 11l-2-4h-2M15 11l1-3h2'],
  'rental-bicycle': ['Bicycle rental', 'M5 17a3 3 0 1 0 0-.01M19 17a3 3 0 1 0 0-.01M5 17l4-8h6l4 8M9 9l3 8M14 6h2'],
  'rental-car': ['Car rental', 'M3 16v-4l2-5h14l2 5v4zM5 16v3M19 16v3M7 12.5h.5M16.5 12.5h.5'],
  fuel: ['Fuel', 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8l3 3v6a2 2 0 0 0 4 0V9l-3-3'],
  'rest-stop': ['Rest stop', 'M4 13h16M6 13v6M18 13v6M5 9h14'],
  atm: ['ATM', 'M12 3v18M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6'],
  clinic: ['Clinic', 'M12 5v14M5 12h14'],
  hospital: ['Hospital', 'M12 5v14M5 12h14'],
  'boat-pier': ['Boat pier', 'M3 18c3 2 6 2 9 0s6-2 9 0M5 15l1-5h12l1 5M12 10V4'],
  'bus-station': ['Bus station', 'M5 4h14v12H5zM5 11h14M7 19v-3M17 19v-3'],
  border: ['Border crossing', 'M5 21V4M5 4h12l-2 4 2 4H5'],
  airport: ['Airport', 'M3 14l18-7-5 14-3-6zM13 15l-4 4']
};

export const typeLabel = t => T[t]?.[0] || String(t || 'Service').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
export const typeIcon = t => T[t]?.[1] || 'M12 11.5v1';

