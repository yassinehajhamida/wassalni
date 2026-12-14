/**
 * Wassalni illustrations — drawn in the same flat style as the logo's buses:
 * yellow body, blue roof band, white windscreen with black outline, round white lights,
 * green/blue livery stripes, the "216" plate.
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../theme';

type BusFrontProps = { width?: number; code?: string; fleet?: string; broken?: boolean; tint?: string };

export function BusFront({ width = 120, code = '216', fleet = 'C2384', broken, tint }: BusFrontProps) {
  const h = (width * 215) / 200;
  return (
    <Svg width={width} height={h} viewBox="0 0 200 215">
      <Defs>
        <LinearGradient id="bf-body" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.busYellowLight} />
          <Stop offset="0.45" stopColor={colors.busYellow} />
          <Stop offset="1" stopColor={colors.busYellowDark} />
        </LinearGradient>
        <LinearGradient id="bf-glass" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor={colors.glass} />
          <Stop offset="1" stopColor={colors.glassShade} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="100" cy="207" rx="92" ry="7" fill="rgba(0,0,0,0.18)" />
      <Rect x="24" y="182" width="30" height="24" rx="6" fill="#1E1E1E" />
      <Rect x="146" y="182" width="30" height="24" rx="6" fill="#1E1E1E" />
      {/* mirrors */}
      <Path d="M14 58 H4 V92" stroke="#1E1E1E" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Rect x="0" y="84" width="9" height="26" rx="3" fill="#1E1E1E" />
      <Path d="M186 58 H196 V92" stroke="#1E1E1E" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Rect x="191" y="84" width="9" height="26" rx="3" fill="#1E1E1E" />
      {/* body */}
      <Rect x="12" y="8" width="176" height="184" rx="24" fill="url(#bf-body)" />
      <Path d="M12 34 Q12 8 38 8 H162 Q188 8 188 34 V44 H12 Z" fill={tint ?? colors.busBlue} />
      {/* destination display */}
      <Rect x="60" y="14" width="80" height="22" rx="4" fill="#161616" />
      <SvgText x="100" y="32" fontSize="20" fontFamily={fonts.badge} fill={colors.orange} textAnchor="middle">
        {code}
      </SvgText>
      {/* windscreen */}
      <Rect x="22" y="48" width="156" height="88" rx="10" fill="url(#bf-glass)" stroke="#242424" strokeWidth="3.5" />
      <Line x1="100" y1="48" x2="100" y2="136" stroke="#242424" strokeWidth="3.5" />
      <Polygon points="30,56 62,56 40,96 30,96" fill="#FFFFFF" opacity="0.9" />
      <Line x1="72" y1="132" x2="50" y2="96" stroke="#2A2A2A" strokeWidth="3" strokeLinecap="round" />
      <Line x1="72" y1="132" x2="88" y2="104" stroke="#2A2A2A" strokeWidth="1.5" strokeLinecap="round" />
      <Line x1="130" y1="132" x2="110" y2="96" stroke="#2A2A2A" strokeWidth="3" strokeLinecap="round" />
      <Line x1="130" y1="132" x2="148" y2="106" stroke="#2A2A2A" strokeWidth="1.5" strokeLinecap="round" />
      {/* fleet number */}
      <SvgText x="46" y="152" fontSize="10" fontStyle="italic" fill={colors.busBlueDark}>
        {fleet}
      </SvgText>
      {/* lights */}
      <G fill="#FFFFFF">
        <Circle cx="30" cy="160" r="6" />
        <Circle cx="44" cy="164" r="5" />
        <Circle cx="30" cy="174" r="4" />
        <Circle cx="170" cy="160" r="6" />
        <Circle cx="156" cy="164" r="5" />
        <Circle cx="170" cy="174" r="4" />
      </G>
      {/* plate */}
      <Rect x="78" y="172" width="44" height="13" rx="2" fill="#FFFFFF" stroke="#2A2A2A" strokeWidth="1.5" />
      <SvgText x="100" y="182.5" fontSize="10" fill="#111" textAnchor="middle" fontFamily={fonts.sansBold}>
        216
      </SvgText>
      <Circle cx="66" cy="178" r="1.6" fill="#111" />
      {broken && (
        <G>
          <Path d="M168 2 L196 50 H140 Z" fill={colors.danger} stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
          <Rect x="165.5" y="18" width="5" height="17" rx="2" fill="#FFFFFF" />
          <Circle cx="168" cy="42" r="3" fill="#FFFFFF" />
        </G>
      )}
    </Svg>
  );
}

export function BusSide({ width = 260, code, flip }: { width?: number; code?: string; flip?: boolean }) {
  const h = (width * 132) / 320;
  return (
    <Svg width={width} height={h} viewBox="0 0 320 132" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Defs>
        <LinearGradient id="bs-body" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.busYellowLight} />
          <Stop offset="0.5" stopColor={colors.busYellow} />
          <Stop offset="1" stopColor={colors.busYellowDark} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="160" cy="124" rx="150" ry="6" fill="rgba(0,0,0,0.16)" />
      <Path d="M14 22 Q14 8 30 8 H300 Q312 8 312 22 V102 Q312 110 304 110 H18 Q8 110 8 100 V40 Z" fill="url(#bs-body)" />
      <Path d="M14 22 Q14 8 30 8 H300 Q312 8 312 22 V24 H12 Z" fill={colors.busBlue} />
      {/* front windscreen (bus faces left) */}
      <Path d="M10 30 H34 V78 H8 Z" fill={colors.glass} stroke="#242424" strokeWidth="3" />
      {/* door */}
      <Rect x="42" y="30" width="30" height="72" rx="3" fill={colors.glass} stroke="#242424" strokeWidth="3" />
      <Line x1="57" y1="30" x2="57" y2="102" stroke="#242424" strokeWidth="2.5" />
      {/* windows */}
      {[84, 122, 160, 198, 236, 274].map((x) => (
        <Rect key={x} x={x} y="30" width="32" height="36" rx="4" fill={colors.glass} stroke="#242424" strokeWidth="3" />
      ))}
      {code && (
        <G>
          <Rect x="88" y="12" width="44" height="10" rx="2" fill="#161616" />
          <SvgText x="110" y="21" fontSize="10" fontFamily={fonts.badge} fill={colors.orange} textAnchor="middle">
            {code}
          </SvgText>
        </G>
      )}
      {/* livery stripes */}
      <Rect x="80" y="74" width="232" height="6" fill={colors.stripeGreen} />
      <Rect x="80" y="81" width="232" height="3" fill={colors.stripeBlue} />
      <Rect x="196" y="86" width="6" height="18" fill="#242424" />
      {/* wheels */}
      {[70, 252].map((x) => (
        <G key={x}>
          <Circle cx={x} cy="108" r="17" fill="#1E1E1E" />
          <Circle cx={x} cy="108" r="8" fill="#9A9A9A" />
        </G>
      ))}
      <Circle cx="16" cy="94" r="4" fill="#FFFFFF" />
    </Svg>
  );
}

/** Bus station / shelter, matching the bus livery. */
export function StationShelter({ width = 260, codes = ['3', '5', '28'], label }: { width?: number; codes?: string[]; label?: string }) {
  const h = (width * 214) / 290;
  return (
    <Svg width={width} height={h} viewBox="0 0 290 214">
      <Defs>
        <LinearGradient id="st-glass" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor={colors.glassShade} stopOpacity="0.95" />
        </LinearGradient>
        <LinearGradient id="st-roof" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.busBlue} />
          <Stop offset="1" stopColor={colors.busBlueDark} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="140" cy="203" rx="138" ry="8" fill="rgba(0,0,0,0.16)" />
      <Rect x="6" y="188" width="236" height="12" rx="3" fill="#E9D7B4" />
      {/* posts */}
      <Rect x="26" y="40" width="9" height="150" fill="#242424" />
      <Rect x="208" y="40" width="9" height="150" fill="#242424" />
      {/* back glass */}
      <Rect x="35" y="58" width="173" height="116" rx="4" fill="url(#st-glass)" stroke="#242424" strokeWidth="3" />
      <Polygon points="120,62 150,62 112,170 84,170" fill="#FFFFFF" opacity="0.7" />
      <Rect x="35" y="146" width="173" height="6" fill={colors.stripeGreen} />
      <Rect x="35" y="153" width="173" height="3" fill={colors.stripeBlue} />
      {/* network map poster */}
      <Rect x="46" y="70" width="46" height="64" rx="3" fill={colors.busYellow} stroke="#242424" strokeWidth="2" />
      <Path d="M52 124 L64 100 L78 108 L86 80" stroke={colors.busBlue} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M52 86 L70 92 L84 118" stroke={colors.stripeGreen} strokeWidth="3" fill="none" strokeLinecap="round" />
      {[[64, 100], [78, 108], [70, 92]].map(([x, y]) => (
        <Circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#FFFFFF" stroke="#242424" strokeWidth="1.5" />
      ))}
      {/* bench */}
      <Rect x="104" y="160" width="92" height="9" rx="3" fill={colors.busYellowDark} />
      <Rect x="110" y="169" width="5" height="19" fill="#242424" />
      <Rect x="185" y="169" width="5" height="19" fill="#242424" />
      {/* roof */}
      <Path d="M10 36 Q10 22 24 22 H220 Q234 22 234 36 V46 H10 Z" fill="url(#st-roof)" />
      <Rect x="10" y="46" width="224" height="12" fill={colors.busYellow} />
      <Rect x="10" y="57" width="224" height="3" fill={colors.busYellowDark} />
      <SvgText x="122" y="42" fontSize="17" fontFamily={fonts.calligraphy} fill="#FFFFFF" textAnchor="middle">
        محطة
      </SvgText>
      {label ? (
        <SvgText x="122" y="55.5" fontSize="9" fontFamily={fonts.sansBold} fill="#111" textAnchor="middle" letterSpacing="1">
          {label.toUpperCase()}
        </SvgText>
      ) : null}
      {/* bus stop sign */}
      <Rect x="252" y="40" width="7" height="150" fill="#242424" />
      <Circle cx="255.5" cy="40" r="26" fill={colors.busYellow} stroke="#161616" strokeWidth="3.5" />
      <Rect x="241" y="26" width="29" height="24" rx="5" fill="#161616" />
      <Rect x="245" y="30" width="21" height="9" rx="2" fill="#FFFFFF" />
      <Circle cx="247" cy="53" r="3.5" fill="#161616" />
      <Circle cx="264" cy="53" r="3.5" fill="#161616" />
      <Rect x="234" y="72" width="43" height={14 + Math.min(codes.length, 4) * 15} rx="4" fill={colors.busBlue} stroke="#161616" strokeWidth="2" />
      {codes.slice(0, 4).map((c, i) => (
        <SvgText key={c} x="255.5" y={90 + i * 15} fontSize="14" fontFamily={fonts.badge} fill="#FFFFFF" textAnchor="middle">
          {c}
        </SvgText>
      ))}
    </Svg>
  );
}

/** Five-petal jasmine flower (the mechmoum), as one path per petal: no transforms, so it renders the same everywhere. */
function Jasmine({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const petals = [0, 1, 2, 3, 4].map((i) => {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const tip = (d: number, da = 0) => `${(cx + Math.cos(a + da) * d).toFixed(2)} ${(cy + Math.sin(a + da) * d).toFixed(2)}`;
    return `M${cx} ${cy} Q${tip(r * 0.75, -0.55)} ${tip(r)} Q${tip(r * 0.75, 0.55)} ${cx} ${cy} Z`;
  });
  return (
    <G>
      {petals.map((d) => (
        <Path key={d} d={d} fill="#FFFFFF" stroke="#E4DCCF" strokeWidth="0.8" />
      ))}
      <Circle cx={cx} cy={cy} r={r * 0.2} fill={colors.sun} />
    </G>
  );
}

/**
 * Sidi Bou Said door: the blue studded arch, opening onto the brand yellow, with a jasmine sprig.
 * Children (e.g. a bus) are drawn inside the opening, sitting on the doorstep.
 */
export function TunisDoor({ width = 200, children }: { width?: number; children?: React.ReactNode }) {
  const h = (width * 260) / 200;
  const k = width / 200;
  // studs along the middle of the blue frame: the arch, then both sides
  const studs: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i * Math.PI) / 12;
    studs.push([100 + Math.cos(a) * 78, 100 + Math.sin(a) * 78]);
  }
  for (let y = 116; y <= 240; y += 16) studs.push([22, y], [178, y]);
  return (
    <View style={{ width, height: h }}>
      <Svg width={width} height={h} viewBox="0 0 200 260">
        <Defs>
          <LinearGradient id="door-open" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.yellowSoft} />
            <Stop offset="0.55" stopColor={colors.sun} />
            <Stop offset="1" stopColor={colors.orange} />
          </LinearGradient>
        </Defs>
        <Path d="M14 254 V100 A86 86 0 0 1 186 100 V254 Z" fill={colors.sidiBlue} />
        <Path d="M30 254 V100 A70 70 0 0 1 170 100 V254 Z" fill="url(#door-open)" />
        {studs.map(([x, y]) => (
          <Circle key={`${x.toFixed(1)}-${y.toFixed(1)}`} cx={x} cy={y} r="2.6" fill={colors.ink} />
        ))}
        <Rect x="4" y="250" width="192" height="9" rx="2.5" fill="#E9D7B4" />
        {/* jasmine sprig hanging over the top right of the arch */}
        <Path d="M200 18 Q176 20 160 38 Q150 50 148 62" stroke="#3F8F4E" strokeWidth="2" fill="none" strokeLinecap="round" />
        <Path d="M172 24 Q168 14 160 12" stroke="#3F8F4E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <Jasmine cx={160} cy={13} r={10} />
        <Jasmine cx={180} cy={31} r={12} />
        <Jasmine cx={148} cy={64} r={10} />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 8 * k, alignItems: 'center' }}>{children}</View>
    </View>
  );
}

/** Small map marker version of the bus (front view). */
export function BusGlyph({ size = 26, broken, mine }: { size?: number; broken?: boolean; mine?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Rect x="4" y="2" width="32" height="34" rx="7" fill={broken ? '#BDBDBD' : colors.busYellow} stroke="#161616" strokeWidth="2.5" />
      <Path d="M4 10 Q4 2 11 2 H29 Q36 2 36 10 V11 H4 Z" fill={mine ? colors.stripeGreen : colors.busBlue} />
      <Rect x="8" y="13" width="24" height="12" rx="2.5" fill={colors.glass} stroke="#161616" strokeWidth="1.8" />
      <Circle cx="10" cy="30" r="2.2" fill="#FFFFFF" />
      <Circle cx="30" cy="30" r="2.2" fill="#FFFFFF" />
      <Rect x="7" y="36" width="7" height="3" rx="1" fill="#161616" />
      <Rect x="26" y="36" width="7" height="3" rx="1" fill="#161616" />
    </Svg>
  );
}

/** Small map marker version of the station shelter. */
export function StationGlyph({ size = 26, active }: { size?: number; active?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx="20" cy="20" r="18" fill={active ? colors.ink : '#FFFFFF'} stroke={colors.ink} strokeWidth="2.5" />
      <Path d="M9 15 Q9 11 13 11 H27 Q31 11 31 15 V17 H9 Z" fill={colors.busBlue} />
      <Rect x="9" y="17" width="22" height="3" fill={colors.busYellow} />
      <Rect x="11" y="20" width="2.6" height="11" fill={active ? '#FFFFFF' : colors.ink} />
      <Rect x="26.4" y="20" width="2.6" height="11" fill={active ? '#FFFFFF' : colors.ink} />
      <Rect x="14.5" y="21" width="11" height="7" rx="1" fill={colors.glass} stroke={active ? '#FFFFFF' : colors.ink} strokeWidth="1.2" />
      <Rect x="14" y="28.5" width="12" height="2" rx="1" fill={colors.busYellowDark} />
    </Svg>
  );
}

/** Walking person glyph for trip legs. */
export function WalkGlyph({ size = 20, color = colors.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="13.5" cy="4" r="2.2" fill={color} />
      <Path
        d="M10.5 8.5 L14 7.5 L16 11.5 L19 12.5 M14 7.5 L12.5 14 L15.5 17 L16.5 22 M12.5 14 L9.5 17.5 L6.5 19 M10.5 8.5 L7.5 11 L7 13.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** Destination pin in brand colours. */
export function DestinationPin({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 32 40">
      <Path d="M16 39 C16 39 3 24 3 15 A13 13 0 0 1 29 15 C29 24 16 39 16 39 Z" fill={colors.ink} />
      <Circle cx="16" cy="15" r="6.5" fill={colors.orange} />
    </Svg>
  );
}

/** Icons for report types — flat, same stroke weight as the illustrations. */
export function ReportIcon({ type, size = 30 }: { type: string; size?: number }) {
  const s = '#161616';
  const common = { stroke: s, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {type === 'breakdown' && (
        <G>
          <Rect x="5" y="6" width="22" height="18" rx="4" fill={colors.busYellow} {...common} />
          <Rect x="8" y="9" width="16" height="7" rx="1.5" fill={colors.glass} {...common} strokeWidth={1.6} />
          <Path d="M20 20 L28 28 M26 20 L20 26" {...common} stroke={colors.danger} strokeWidth={3} />
        </G>
      )}
      {type === 'accident' && (
        <G>
          <Path d="M16 4 L29 27 H3 Z" fill={colors.warn} {...common} />
          <Path d="M16 12 V19" {...common} stroke="#FFFFFF" strokeWidth={3} />
          <Circle cx="16" cy="23" r="1.8" fill="#FFFFFF" />
        </G>
      )}
      {type === 'crowded' && (
        <G>
          {[8, 16, 24].map((x, i) => (
            <G key={x}>
              <Circle cx={x} cy={i === 1 ? 9 : 11} r="3.6" fill={i === 1 ? colors.busBlue : colors.busYellow} {...common} strokeWidth={1.8} />
              <Path d={`M${x - 5} 27 Q${x - 5} ${i === 1 ? 15 : 17} ${x} ${i === 1 ? 15 : 17} Q${x + 5} ${i === 1 ? 15 : 17} ${x + 5} 27`} fill={i === 1 ? colors.busBlue : colors.busYellow} {...common} strokeWidth={1.8} />
            </G>
          ))}
        </G>
      )}
      {type === 'delay' && (
        <G>
          <Circle cx="16" cy="17" r="11" fill="#FFFFFF" {...common} />
          <Path d="M16 10 V17 L21 20" {...common} stroke={colors.danger} />
          <Path d="M12 3 H20" {...common} />
        </G>
      )}
      {type === 'comfort' && (
        <G>
          <Path d="M16 4 V28 M5.6 10 L26.4 22 M5.6 22 L26.4 10" {...common} stroke={colors.busBlue} />
          <Circle cx="16" cy="16" r="3.5" fill={colors.glass} {...common} strokeWidth={1.8} />
        </G>
      )}
      {type === 'other' && (
        <G>
          <Path d="M6 8 H26 V22 H14 L8 27 V22 H6 Z" fill={colors.glass} {...common} />
          <Circle cx="11" cy="15" r="1.6" fill={s} />
          <Circle cx="16" cy="15" r="1.6" fill={s} />
          <Circle cx="21" cy="15" r="1.6" fill={s} />
        </G>
      )}
    </Svg>
  );
}
