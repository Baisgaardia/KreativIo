import L from 'leaflet';

export const DANISH_ZOOM_CONTROL_OPTIONS: L.Control.ZoomOptions = {
  zoomInTitle: 'Zoom ind',
  zoomOutTitle: 'Zoom ud',
};

/**
 * Tilføjer dansksprogede kortfliser (Google Maps med hl=da), så lande- og bynavne
 * vises på dansk (f.eks. Tyskland, Østrig, Grækenland, Sydkorea, Japan).
 */
export function addDanishMapTileLayer(map: L.Map): L.TileLayer {
  return L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=da&x={x}&y={y}&z={z}', {
    subdomains: ['0', '1', '2', '3'],
    attribution: '&copy; Google Maps',
    maxZoom: 19,
  }).addTo(map);
}
