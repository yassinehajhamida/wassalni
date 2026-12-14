import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, type MapStyleElement } from 'react-native-maps';
import { BusMarkerView, DestinationMarkerView, OriginDot, StationMarkerView, type LiveMapProps } from './markers';
import { TUNIS_CENTER } from '../../data/network';

/** Light, neutral Google map style so the yellow buses and UI stay in front (Android). */
const mapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#F2F0EB' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7D786F' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }, { weight: 3 }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DCEAD3' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FFE9B0' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#F5D27A' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#C4DDEF' }] },
];

const darkStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#1B1B1F' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8A857C' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1B1B1F' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2C2C32' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#111C26' }] },
];

/** Custom-view markers need tracksViewChanges for their first frames on Android, then off for performance. */
function useSettled(ms = 800) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return settled;
}

export default function LiveMap(p: LiveMapProps) {
  const ref = useRef<MapView>(null);
  const settled = useSettled();
  const focusKey = p.focus?.map((f) => `${f.lat.toFixed(4)},${f.lng.toFixed(4)}`).join('|');

  useEffect(() => {
    if (!p.focus?.length || !ref.current) return;
    ref.current.fitToCoordinates(
      p.focus.map((f) => ({ latitude: f.lat, longitude: f.lng })),
      { edgePadding: { top: (p.topInset ?? 80) + 40, right: 50, bottom: (p.bottomInset ?? 200) + 30, left: 50 }, animated: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      customMapStyle={p.dark ? darkStyle : mapStyle}
      userInterfaceStyle={p.dark ? 'dark' : 'light'}
      initialRegion={{ latitude: TUNIS_CENTER.lat, longitude: TUNIS_CENTER.lng, latitudeDelta: 0.14, longitudeDelta: 0.14 }}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      mapPadding={{ top: p.topInset ?? 0, right: 0, bottom: p.bottomInset ?? 0, left: 0 }}
      onLongPress={(e) => p.onLongPress?.({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}
    >
      {p.routes?.map((r, i) => (
        <Polyline
          key={`r${i}`}
          coordinates={r.coords.map((c) => ({ latitude: c.lat, longitude: c.lng }))}
          strokeColor={r.color}
          strokeWidth={r.width ?? 6}
          lineDashPattern={r.dashed ? [4, 8] : undefined}
          lineCap="round"
          lineJoin="round"
        />
      ))}
      {p.stations.map((s) => (
        <Marker
          key={s.id}
          coordinate={{ latitude: s.lat, longitude: s.lng }}
          anchor={{ x: 0.5, y: s.id === p.selectedStationId ? 0.25 : 0.5 }}
          tracksViewChanges={!settled}
          onPress={() => p.onStationPress?.(s.id)}
          title={s.name}
          description={s.nameAr}
        >
          <StationMarkerView station={s} selected={s.id === p.selectedStationId} />
        </Marker>
      ))}
      {p.vehicles.map((v) => (
        <Marker
          key={v.id}
          coordinate={{ latitude: v.lat, longitude: v.lng }}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={!settled || v.id === p.highlightVehicleId}
          onPress={() => p.onVehiclePress?.(v.id)}
          zIndex={v.id === p.highlightVehicleId ? 100 : 10}
        >
          <BusMarkerView vehicle={v} highlighted={v.id === p.highlightVehicleId} />
        </Marker>
      ))}
      {p.origin && (
        <Marker coordinate={{ latitude: p.origin.lat, longitude: p.origin.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={!settled}>
          <OriginDot />
        </Marker>
      )}
      {p.destination && (
        <Marker coordinate={{ latitude: p.destination.lat, longitude: p.destination.lng }} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={!settled} zIndex={200}>
          <DestinationMarkerView />
        </Marker>
      )}
    </MapView>
  );
}
