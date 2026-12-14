/** Intro: plays the Wassalni logo animation, then opens the right space for the signed-in account. */
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppContext';
import { Glass, T } from '../components/ui';

/**
 * The intro video has its own background: a straight vertical gradient, the same on every frame,
 * from #FECA00 on its top edge to #FDA800 on its bottom edge (red stays ~254, only green moves).
 * The screen behind it continues that exact gradient, so the video edges disappear.
 */
const VIDEO_TOP_G = 202; // #FECA00
const VIDEO_BOTTOM_G = 168; // #FDA800
const VIDEO_MAX = 520;

const hex = (g: number) => `#FE${Math.round(Math.min(235, Math.max(130, g))).toString(16).padStart(2, '0').toUpperCase()}00`;

/** Screen gradient colours: the video's own gradient, carried on at the same slope above and below it. */
function screenGradient(width: number, height: number): [string, string] {
  const side = Math.min(width, VIDEO_MAX);
  const above = (height - side) / 2; // the video is centred
  const slope = (VIDEO_TOP_G - VIDEO_BOTTOM_G) / side; // green lost per pixel
  return [hex(VIDEO_TOP_G + slope * above), hex(VIDEO_BOTTOM_G - slope * above)];
}

export default function Intro() {
  const { user, t } = useApp();
  const { skip } = useLocalSearchParams<{ skip?: string }>();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [size, setSize] = useState({ width: win.width, height: win.height });
  const done = useRef(false);

  const go = useCallback(() => {
    if (done.current) return;
    done.current = true;
    if (!user) router.replace('/welcome');
    else if (user.role === 'driver') router.replace('/driver');
    else router.replace('/(passenger)');
  }, [user]);

  const player = useVideoPlayer(require('../../assets/brand/intro.mp4'), (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });
  useEventListener(player, 'playToEnd', go);

  React.useEffect(() => {
    if (skip) go();
    const fallback = setTimeout(go, 9500); // never get stuck if the video can't play
    return () => clearTimeout(fallback);
  }, [go, skip]);

  return (
    <LinearGradient
      colors={screenGradient(size.width, size.height)}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ width: '100%', aspectRatio: 1, maxWidth: VIDEO_MAX }}>
        <VideoView player={player} nativeControls={false} contentFit="contain" style={{ flex: 1, backgroundColor: 'transparent' }} />
      </View>
      <Pressable onPress={go} style={{ position: 'absolute', top: insets.top + 12, right: 16 }}>
        <Glass style={{ paddingHorizontal: 16, height: 36, justifyContent: 'center' }}>
          <T v="label">{t('skip')}</T>
        </Glass>
      </Pressable>
    </LinearGradient>
  );
}
