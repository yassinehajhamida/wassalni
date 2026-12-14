import React from 'react';
import { Text, View } from 'react-native';
import { BusGlyph, DestinationPin, StationGlyph } from '../illustrations';
import { colors, fonts, radius } from '../../theme';
import { lineById } from '../../data/network';
import type { LatLng, Station, Vehicle } from '../../types';

export type MapRoute = { coords: LatLng[]; color: string; dashed?: boolean; width?: number };

export type LiveMapProps = {
  vehicles: Vehicle[];
  stations: Station[];
  routes?: MapRoute[];
  origin?: LatLng | null;
  destination?: LatLng | null;
  selectedStationId?: string | null;
  highlightVehicleId?: string | null;
  focus?: LatLng[];
  onStationPress?: (id: string) => void;
  onVehiclePress?: (id: string) => void;
  onLongPress?: (p: LatLng) => void;
  bottomInset?: number;
  topInset?: number;
  dark?: boolean;
};

const markerShadow = { shadowColor: '#1E1400', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.18, shadowRadius: 6, elevation: 4 };

/** Bus marker: white pill with the bus illustration and the line number. */
export function BusMarkerView({ vehicle, highlighted }: { vehicle: Vehicle; highlighted?: boolean }) {
  const line = lineById[vehicle.lineId];
  const broken = vehicle.status !== 'in_service';
  const bg = broken ? colors.danger : highlighted ? colors.ink : colors.white;
  const fg = broken || highlighted ? colors.white : colors.ink;
  return (
    <View style={{ width: 70, alignItems: 'center' }}>
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, borderRadius: radius.pill, paddingLeft: 3, paddingRight: 9, height: highlighted ? 34 : 30 },
          markerShadow,
        ]}
      >
        <View style={{ width: highlighted ? 28 : 24, height: highlighted ? 28 : 24, borderRadius: 14, backgroundColor: broken ? '#FFFFFF' : vehicle.mine ? '#DDF3E3' : colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
          <BusGlyph size={highlighted ? 20 : 17} broken={broken} mine={vehicle.mine} />
        </View>
        {!broken && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: line?.color === '#111111' ? '#9A9AA2' : line?.color }} />}
        <Text style={{ fontFamily: fonts.sansHeavy, fontSize: 12.5, color: fg }}>{broken ? '!' : (line?.code ?? '?')}</Text>
      </View>
    </View>
  );
}

/** Station marker; the selected one gets a name label underneath, like the reference. */
export function StationMarkerView({ station, selected, label }: { station: Station; selected?: boolean; label?: string }) {
  const s = selected ? 34 : station.hub ? 24 : 20;
  return (
    <View style={{ alignItems: 'center', width: selected ? 140 : s }}>
      <View style={[{ borderRadius: s / 2 }, markerShadow]}>
        <StationGlyph size={s} active={selected} />
      </View>
      {selected && (
        <View style={{ marginTop: 4, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3, ...markerShadow }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.sansBold, fontSize: 11, color: colors.ink }}>
            {label ?? station.name}
          </Text>
        </View>
      )}
    </View>
  );
}

export function OriginDot() {
  return (
    <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(47,111,216,0.18)', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: colors.busBlue, borderWidth: 3, borderColor: colors.white, ...markerShadow }} />
    </View>
  );
}

export function DestinationMarkerView() {
  return <DestinationPin size={30} />;
}
