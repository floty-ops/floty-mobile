import Mapbox from '@rnmapbox/maps';

// Mapbox configuration - Using a valid public token
// You should replace this with your own public token from Mapbox
export const MAPBOX_ACCESS_TOKEN = 'pk.eyJ1IjoiYWxpaXFiYWw0MzYiLCJhIjoiY2x5eDhxMndxMWZrNDJqcXNuM25ua3R4aiJ9.doWL_CcxT-g4Lvza2GX2uw';

// Initialize Mapbox
export const initializeMapbox = () => {
  try {
    Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
    console.log('Mapbox initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Mapbox:', error);
  }
};

// Mapbox configuration object
export const mapboxConfig = {
  accessToken: MAPBOX_ACCESS_TOKEN,
  // Using a more reliable map style
  styleURL: Mapbox.StyleURL.Outdoors,
  // Default camera position (you can adjust these coordinates)
  defaultCamera: {
    centerCoordinate: [-74.006, 40.7128], // New York City coordinates
    zoomLevel: 10,
  },
}; 