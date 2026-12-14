/** Brand kit: Wassalni illustrations, components and tokens in one screen (open /brand in development). */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search } from '../components/icons';
import { AvatarStack, Button, Card, Chip, IllustrationTile, LinePill, ReportTile, Segmented, T, Tag } from '../components/ui';
import { BusFront, BusGlyph, BusSide, DestinationPin, StationGlyph, StationShelter } from '../components/illustrations';
import { colors, fonts } from '../theme';
import { lines } from '../data/network';

const swatches: [string, string][] = [
  ['Yellow', colors.yellow], ['Orange', colors.orange], ['Sun', colors.sun], ['Bus blue', colors.busBlue],
  ['Ink', colors.ink], ['Canvas', colors.bg], ['Live', colors.ok], ['Alert', colors.danger],
];

export default function Brand() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40, gap: 14 }}>
      <T v="hero">Brand kit</T>
      <IllustrationTile tone="brand" style={{ height: 170, borderRadius: 32, flexDirection: 'row', gap: 4 }}>
        <BusFront width={96} code="5" />
        <BusFront width={96} code="28" />
        <BusFront width={96} code="20" broken />
      </IllustrationTile>
      <IllustrationTile style={{ height: 210, borderRadius: 32 }}>
        <View style={{ position: 'absolute', right: 6, bottom: 8 }}>
          <StationShelter width={200} codes={['3', '5', '28', '1C']} label="Barcelone" />
        </View>
        <View style={{ position: 'absolute', left: -12, bottom: 12 }}>
          <BusSide width={180} code="3" />
        </View>
      </IllustrationTile>
      <Card>
        <T v="overline">Type</T>
        <T v="title" style={{ marginTop: 8 }}>Instrument Serif</T>
        <T v="h2">Plus Jakarta Sans — interface</T>
        <T v="title">وين ماشي؟</T>
        <T v="body">IBM Plex Sans Arabic · نص الواجهة</T>
      </Card>
      <Card>
        <T v="overline" style={{ marginBottom: 10 }}>Components</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <Chip label="All lines" tone="accent" />
          <Chip label="Stations" icon={<Search size={14} color={colors.white} />} />
          <Tag label="LIVE" tone="live" />
          <Tag label="FASTEST" tone="accent" />
          <Tag label="Estimated" tone="est" />
          <AvatarStack count={4} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {lines.map((l) => (
            <LinePill key={l.id} lineId={l.id} />
          ))}
        </View>
        <Segmented style={{ marginTop: 12 }} value="b" onChange={() => {}} options={[{ key: 'a', label: '1 h' }, { key: 'b', label: '1.5 h' }, { key: 'c', label: '2 h' }]} />
        <Button label="Start trip · arrive 19:01" style={{ marginTop: 12 }} />
      </Card>
      <Card>
        <T v="overline" style={{ marginBottom: 10 }}>Map & reports</T>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <BusGlyph size={34} />
          <BusGlyph size={34} mine />
          <BusGlyph size={34} broken />
          <StationGlyph size={34} />
          <StationGlyph size={34} active />
          <DestinationPin size={28} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {['breakdown', 'accident', 'crowded', 'delay', 'comfort', 'other'].map((k) => (
            <ReportTile key={k} type={k} size={46} />
          ))}
        </View>
      </Card>
      <Card>
        <T v="overline" style={{ marginBottom: 10 }}>Colour</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {swatches.map(([n, c]) => (
            <View key={n} style={{ width: 72, gap: 4 }}>
              <View style={{ height: 48, borderRadius: 16, backgroundColor: c, borderWidth: 1, borderColor: colors.line }} />
              <T v="label" style={{ fontFamily: fonts.sansSemi }}>{n}</T>
              <T v="caption">{c}</T>
            </View>
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}
