/**
 * Web preview map (react-native-maps has no web support).
 * A drawn schematic of Greater Tunis with the same markers as the phone app.
 * Coastline, lakes and sebkhas are hand-traced approximations — decoration only.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { BusMarkerView, DestinationMarkerView, OriginDot, StationMarkerView, type LiveMapProps } from './markers';
import { lines, stationById, stations as allStations } from '../../data/network';
import type { LatLng } from '../../types';

const KX = Math.cos((36.8 * Math.PI) / 180);

/** Opening view: Tunis from Le Bardo to La Marsa and Ben Arous. */
const DEFAULT_BOUNDS = { minLat: 36.745, maxLat: 36.895, minLng: 10.1, maxLng: 10.335 };
/** Wider than this (degrees of longitude on screen), only hub stations are drawn. */
const ALL_STATIONS_SPAN = 0.08;

type Ring = [number, number][];
// Gulf of Tunis: coast from Raoued to Borj Cédria, closed far out to sea.
const SEA: Ring = [
  [37.2, 10.2], [36.965, 10.22], [36.94, 10.28], [36.925, 10.312], [36.9, 10.33], [36.893, 10.334], [36.88, 10.345], [36.866, 10.352],
  [36.852, 10.336], [36.838, 10.325], [36.826, 10.315], [36.812, 10.307], [36.79, 10.3], [36.762, 10.305], [36.74, 10.322],
  [36.727, 10.35], [36.705, 10.39], [36.69, 10.45], [36.6, 10.7], [37.2, 10.7],
];
const LAKE_NORTH: Ring = [[36.832, 10.205], [36.84, 10.235], [36.838, 10.268], [36.828, 10.29], [36.814, 10.29], [36.806, 10.262], [36.803, 10.21]];
const LAKE_SOUTH: Ring = [[36.797, 10.205], [36.799, 10.245], [36.794, 10.27], [36.784, 10.268], [36.781, 10.235], [36.786, 10.205]];
const SEBKHA_SIJOUMI: Ring = [[36.788, 10.135], [36.789, 10.163], [36.782, 10.172], [36.768, 10.172], [36.756, 10.15], [36.764, 10.126]];
const SEBKHA_ARIANA: Ring = [[36.905, 10.2], [36.925, 10.225], [36.94, 10.262], [36.925, 10.283], [36.9, 10.268], [36.888, 10.232]];
const AV_BOURGUIBA: LatLng[] = [{ lat: 36.7999, lng: 10.1806 }, { lat: 36.8001, lng: 10.188 }, { lat: 36.8003, lng: 10.1946 }, { lat: 36.802, lng: 10.24 }];

const LIGHT = { land: '#F2F0EB', water: '#C4DDEF', medina: '#ECE5D8', park: '#DCEAD3', highway: '#FFE9B0', road: '#FFFFFF', label: '#A59C8C', waterLabel: '#7FA6C4' };
const DARK = { land: '#1B1B1F', water: '#111C26', medina: '#232228', park: '#1F2620', highway: '#3A3426', road: '#2C2C32', label: '#5E5A54', waterLabel: '#3D5468' };

export default function LiveMap(p: LiveMapProps) {
  const pal = p.dark ? DARK : LIGHT;
  const [size, setSize] = useState({ w: 390, h: 700 });

  const view = useMemo(() => {
    const top = p.topInset ?? 80;
    const bottom = p.bottomInset ?? 200;
    const pts = p.focus?.length ? p.focus : null;
    let b = pts
      ? {
          minLat: Math.min(...pts.map((x) => x.lat)), maxLat: Math.max(...pts.map((x) => x.lat)),
          minLng: Math.min(...pts.map((x) => x.lng)), maxLng: Math.max(...pts.map((x) => x.lng)),
        }
      : DEFAULT_BOUNDS;
    const pad = 0.0025;
    b = { minLat: b.minLat - pad, maxLat: b.maxLat + pad, minLng: b.minLng - pad, maxLng: b.maxLng + pad };
    const availH = Math.max(120, size.h - top - bottom);
    const scale = Math.min(size.w / ((b.maxLng - b.minLng) * KX), availH / (b.maxLat - b.minLat));
    const cx = (b.minLng + b.maxLng) / 2;
    const cy = (b.minLat + b.maxLat) / 2;
    const toXY = (q: LatLng) => ({
      x: size.w / 2 + (q.lng - cx) * KX * scale,
      y: top + availH / 2 - (q.lat - cy) * scale,
    });
    const fromXY = (x: number, y: number): LatLng => ({
      lng: cx + (x - size.w / 2) / (KX * scale),
      lat: cy - (y - top - availH / 2) / scale,
    });
    return { toXY, fromXY, scale, span: size.w / (KX * scale) };
  }, [size, p.focus, p.topInset, p.bottomInset]);

  const shownStations = p.stations.length ? p.stations : allStations;
  const showAll = shownStations.length <= 40 || view.span < ALL_STATIONS_SPAN;

  const poly = (pts: LatLng[]) => pts.map((q) => { const { x, y } = view.toXY(q); return `${x},${y}`; }).join(' ');
  const area = (pts: [number, number][]) => 'M' + pts.map(([la, ln]) => { const { x, y } = view.toXY({ lat: la, lng: ln }); return `${x} ${y}`; }).join(' L') + ' Z';

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onLongPress={(e) => p.onLongPress?.(view.fromXY(e.nativeEvent.locationX, e.nativeEvent.locationY))}
      >
        <Svg width={size.w} height={size.h}>
          <Rect x={0} y={0} width={size.w} height={size.h} fill={pal.land} />
          <Path d={area(SEA)} fill={pal.water} />
          <Path d={area(LAKE_NORTH)} fill={pal.water} />
          <Path d={area(LAKE_SOUTH)} fill={pal.water} />
          <Path d={area(SEBKHA_SIJOUMI)} fill={pal.water} />
          <Path d={area(SEBKHA_ARIANA)} fill={pal.water} />
          {/* Médina */}
          <Path d={area([[36.8055, 10.1665], [36.8045, 10.1775], [36.7985, 10.1795], [36.7935, 10.1745], [36.7955, 10.1665], [36.8005, 10.1635]])} fill={pal.medina} />
          {/* Belvédère park */}
          <Path d={area([[36.832, 10.17], [36.832, 10.186], [36.8215, 10.186], [36.8215, 10.17]])} fill={pal.park} />
          <Polyline points={poly(AV_BOURGUIBA)} stroke={pal.highway} strokeWidth={9} fill="none" strokeLinecap="round" />
          {/* Rail and fully mapped lines as roads (bus lines with only their two ends would cut across the map). */}
          {lines.filter((l) => l.stops.length > 3).map((l) => (
            <Polyline key={`road-${l.id}`} points={poly(l.stops.map((s) => stationById[s]))} stroke={pal.road} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <SvgText {...view.toXY({ lat: 36.7998, lng: 10.1715 })} fontSize={10} fill={pal.label} textAnchor="middle" fontWeight="700" letterSpacing={2}>
            MÉDINA
          </SvgText>
          <SvgText {...view.toXY({ lat: 36.818, lng: 10.25 })} fontSize={10} fill={pal.waterLabel} textAnchor="middle" fontWeight="700" letterSpacing={2}>
            LAC DE TUNIS
          </SvgText>
          <SvgText {...view.toXY({ lat: 36.775, lng: 10.142 })} fontSize={9} fill={pal.waterLabel} textAnchor="middle" fontWeight="700" letterSpacing={2}>
            SEBKHET SIJOUMI
          </SvgText>
          <SvgText {...view.toXY({ lat: 36.86, lng: 10.4 })} fontSize={10} fill={pal.waterLabel} textAnchor="middle" fontWeight="700" letterSpacing={2}>
            GOLFE DE TUNIS
          </SvgText>
          {p.routes?.map((r, i) => (
            <Polyline
              key={`route-${i}`}
              points={poly(r.coords)}
              stroke={r.color}
              strokeWidth={r.width ?? 6}
              strokeDasharray={r.dashed ? '2 9' : undefined}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      </Pressable>
      {shownStations.map((s) => {
        const sel = s.id === p.selectedStationId;
        if (!showAll && !s.hub && !sel) return null;
        const { x, y } = view.toXY(s);
        if (x < -20 || y < -20 || x > size.w + 20 || y > size.h + 20) return null;
        const r = sel ? 17 : s.hub ? 12 : 10;
        return (
          <Pressable key={s.id} onPress={() => p.onStationPress?.(s.id)} style={{ position: 'absolute', left: x - (sel ? 70 : r), top: y - r, zIndex: sel ? 4 : 1 }}>
            <StationMarkerView station={s} selected={sel} />
          </Pressable>
        );
      })}
      {p.vehicles.map((v) => {
        const { x, y } = view.toXY(v);
        return (
          <Pressable key={v.id} onPress={() => p.onVehiclePress?.(v.id)} style={{ position: 'absolute', left: x - 35, top: y - 15, zIndex: v.id === p.highlightVehicleId ? 5 : 2 }}>
            <BusMarkerView vehicle={v} highlighted={v.id === p.highlightVehicleId} />
          </Pressable>
        );
      })}
      {p.origin && (() => {
        const { x, y } = view.toXY(p.origin);
        return <View pointerEvents="none" style={{ position: 'absolute', left: x - 13, top: y - 13, zIndex: 6 }}><OriginDot /></View>;
      })()}
      {p.destination && (() => {
        const { x, y } = view.toXY(p.destination);
        return <View pointerEvents="none" style={{ position: 'absolute', left: x - 15, top: y - 37, zIndex: 7 }}><DestinationMarkerView /></View>;
      })()}
    </View>
  );
}
