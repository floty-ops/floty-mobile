import React, {useEffect, useState} from 'react';
import {StyleSheet, View, Text, Alert} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import {initializeMapbox, mapboxConfig} from '../config/mapbox';

const MapScreen: React.FC = () => {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    // Initialize Mapbox when component mounts
    try {
      initializeMapbox();
      console.log('Mapbox initialization completed');
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
      setMapError('Failed to initialize Mapbox');
    }
  }, []);

  const onMapLoad = () => {
    console.log('Map loaded successfully');
    setMapLoaded(true);
    setMapError(null);
  };

  const onMapError = () => {
    console.error('Map error occurred');
    setMapError('Failed to load map');
    Alert.alert('Map Error', 'Failed to load map. Please check your internet connection and try again.');
  };

  return (
    <View style={styles.container}>
      {mapError && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{mapError}</Text>
        </View>
      )}
      <Mapbox.MapView
        style={styles.map}
        styleURL={mapboxConfig.styleURL}
        onMapIdle={onMapLoad}
        onMapLoadingError={onMapError}
      >
        <Mapbox.Camera
          defaultSettings={{
            centerCoordinate: mapboxConfig.defaultCamera.centerCoordinate,
            zoomLevel: mapboxConfig.defaultCamera.zoomLevel,
          }}
        />
      </Mapbox.MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  errorContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 0, 0, 0.8)',
    padding: 10,
    borderRadius: 5,
    zIndex: 1000,
  },
  errorText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

export default MapScreen; 