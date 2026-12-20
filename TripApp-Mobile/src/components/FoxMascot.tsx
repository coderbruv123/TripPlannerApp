import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

export type FoxPose = 'idle' | 'running' | 'sleeping';

type Props = {
  pose?: FoxPose;
  /** Rendered width in dp; height follows the pose's aspect ratio. */
  size?: number;
  /** Set false for a static fox. */
  animated?: boolean;
  /** Decorative foxes are hidden from screen readers. */
  decorative?: boolean;
};

// Palette from the mascot artwork (tripplanner_fox_mascot_poses.svg).
const FOX = {
  orange: '#F28A3C',
  orangeDark: '#B5521B',
  legFar: '#9C4416',
  cream: '#FFEFD9',
  teal: '#2DD4BF',
  tealDark: '#1FA896',
  ink: '#16232A',
};

const VIEWBOX: Record<FoxPose, { box: string; w: number; h: number }> = {
  idle: { box: '44 44 140 204', w: 140, h: 204 },
  running: { box: '0 90 200 112', w: 200, h: 112 },
  sleeping: { box: '30 112 140 136', w: 140, h: 136 },
};

const LABELS: Record<FoxPose, string> = {
  idle: 'Friendly fox mascot',
  running: 'Fox mascot running',
  sleeping: 'Fox mascot sleeping',
};

function IdleBody() {
  return (
    <G>
      <Ellipse cx={100} cy={238} rx={48} ry={6} fill="#000" opacity={0.18} />
      {/* body */}
      <Path d="M70 200 Q70 150 100 140 Q130 150 130 200 Q130 232 100 234 Q70 232 70 200Z" fill={FOX.orange} />
      <Ellipse cx={100} cy={202} rx={15} ry={26} fill={FOX.cream} />
      <Ellipse cx={86} cy={233} rx={11} ry={6} fill={FOX.orangeDark} />
      <Ellipse cx={114} cy={233} rx={11} ry={6} fill={FOX.orangeDark} />
      <Path d="M112 146 L124 146 L128 174 L116 167 Z" fill={FOX.tealDark} />
      <Rect x={72} y={136} width={56} height={13} rx={6} fill={FOX.teal} />
      <Path d="M58 96 L66 50 L90 72 Q100 69 110 72 L134 50 L142 96 Q142 132 100 140 Q58 132 58 96Z" fill={FOX.orange} />
      <Path d="M71 66 L74 82 L84 75Z" fill={FOX.orangeDark} />
      <Path d="M129 66 L126 82 L116 75Z" fill={FOX.orangeDark} />
      <Path d="M58 100 Q80 112 100 104 Q120 112 142 100 Q138 132 100 140 Q62 132 58 100Z" fill={FOX.cream} />
      <Path d="M95 115 L105 115 L100 121Z" fill={FOX.ink} />
      <Path d="M94 125 Q100 130 106 125" fill="none" stroke={FOX.ink} strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

function IdleTail() {
  return (
    <G>
      <Path d="M122 200 C170 205 190 150 165 112 C158 150 140 170 118 178 Z" fill={FOX.orange} />
      <Path d="M165 112 C174 130 178 150 172 168 C164 162 158 150 158 134 Z" fill={FOX.cream} />
    </G>
  );
}

function IdleEyes() {
  return (
    <G>
      <Ellipse cx={84} cy={97} rx={4.5} ry={5} fill={FOX.ink} />
      <Ellipse cx={116} cy={97} rx={4.5} ry={5} fill={FOX.ink} />
    </G>
  );
}

function RunningFox() {
  return (
    <G>
      <Ellipse cx={100} cy={190} rx={70} ry={6} fill="#000" opacity={0.18} />
      <G transform="translate(2,15) scale(0.9)">
        <G opacity={0.235}>
          <Line x1={10} y1={150} x2={40} y2={150} stroke={FOX.teal} strokeWidth={3} strokeLinecap="round" />
          <Line x1={4} y1={166} x2={30} y2={166} stroke={FOX.teal} strokeWidth={3} strokeLinecap="round" />
        </G>
        <Rect x={70} y={150} width={9} height={34} rx={4} fill={FOX.legFar} />
        <Rect x={128} y={150} width={9} height={34} rx={4} fill={FOX.legFar} />
        <Path d="M62 150 C30 156 12 128 24 104 C34 124 48 134 70 136Z" fill={FOX.orange} />
        <Path d="M24 104 C18 114 16 126 22 136 C30 134 34 128 36 120Z" fill={FOX.cream} />
        <Ellipse cx={105} cy={140} rx={46} ry={24} fill={FOX.orange} />
        <Ellipse cx={112} cy={155} rx={30} ry={8} fill={FOX.cream} />
        <Rect x={84} y={150} width={9} height={34} rx={4} fill={FOX.orangeDark} />
        <Rect x={142} y={150} width={9} height={34} rx={4} fill={FOX.orangeDark} />
        <Path d="M138 132 Q118 124 96 134 Q112 142 134 144Z" fill={FOX.tealDark} />
        <Path d="M138 120 L142 94 L158 108 Q170 104 182 112 L206 128 L184 138 Q160 148 144 142 Q134 134 138 120Z" fill={FOX.orange} />
        <Path d="M143 100 L146 112 L153 108Z" fill={FOX.orangeDark} />
        <Path d="M152 134 Q172 140 190 134 L206 128 L184 138 Q164 146 148 140Z" fill={FOX.cream} />
        <Path d="M136 124 Q148 130 148 148 L134 146 Q128 136 136 124Z" fill={FOX.teal} />
        <Circle cx={168} cy={118} r={3.5} fill={FOX.ink} />
        <Circle cx={205} cy={128} r={4} fill={FOX.ink} />
      </G>
    </G>
  );
}

function SleepingBody() {
  return (
    <G>
      <Ellipse cx={100} cy={236} rx={66} ry={7} fill="#000" opacity={0.18} />
      <Ellipse cx={100} cy={195} rx={62} ry={38} fill={FOX.orange} />
      <Path d="M44 204 Q50 240 100 238 Q150 236 158 205 Q140 224 100 224 Q62 224 44 204Z" fill={FOX.orange} />
      <Path d="M158 205 Q154 226 138 236 Q150 238 158 205Z" fill={FOX.cream} />
      <Path d="M146 228 Q155 218 158 205 Q164 224 142 237Z" fill={FOX.cream} />
      <Path d="M44 168 L48 140 L62 154 Q70 151 78 154 L92 140 L96 168 Q96 196 70 200 Q44 196 44 168Z" fill={FOX.orange} />
      <Path d="M50 150 L52 160 L58 157Z" fill={FOX.orangeDark} />
      <Path d="M90 150 L88 160 L82 157Z" fill={FOX.orangeDark} />
      <Path d="M44 176 Q58 184 70 180 Q82 184 96 176 Q92 198 70 202 Q48 198 44 176Z" fill={FOX.cream} />
      <Path d="M54 171 Q59 176 64 171" fill="none" stroke={FOX.ink} strokeWidth={2} strokeLinecap="round" />
      <Path d="M76 171 Q81 176 86 171" fill="none" stroke={FOX.ink} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={70} cy={185} r={2.5} fill={FOX.ink} />
      <Path d="M50 196 Q70 212 92 196 L94 206 Q70 222 48 206Z" fill={FOX.teal} />
    </G>
  );
}

function SleepingZs() {
  return (
    <G>
      <SvgText x={112} y={150} fill={FOX.teal} fontSize={14} fontWeight="500">z</SvgText>
      <SvgText x={126} y={132} fill={FOX.teal} fontSize={14} fontWeight="500">Z</SvgText>
    </G>
  );
}

function useLoop(active: boolean, duration: number, easing = Easing.inOut(Easing.sin)) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { v.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => { loop.stop(); v.setValue(0); };
  }, [active, duration, easing, v]);
  return v;
}

function useBlink(active: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { v.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(3200),
        Animated.timing(v, { toValue: 1, duration: 80, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 80, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(400),
      ]),
    );
    loop.start();
    return () => { loop.stop(); v.setValue(0); };
  }, [active, v]);
  return v;
}

function useZFloat(active: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { v.setValue(0); return; }
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: 3000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => { loop.stop(); v.setValue(0); };
  }, [active, v]);
  return v;
}

export function FoxMascot({ pose = 'idle', size = 140, animated = true, decorative = false }: Props) {
  const { box, w, h } = VIEWBOX[pose];
  const height = (size * h) / w;

  // Idle animations
  const idleBob = useLoop(animated && pose === 'idle', 2000);
  const tailSwish = useLoop(animated && pose === 'idle', 1300);
  const blink = useBlink(animated && pose === 'idle');

  // Running animations
  const runBounce = useLoop(animated && pose === 'running', 260, Easing.inOut(Easing.quad));
  const runTilt = useLoop(animated && pose === 'running', 520, Easing.inOut(Easing.sin));

  // Sleeping animations
  const breathe = useLoop(animated && pose === 'sleeping', 1600);
  const zFloat = useZFloat(animated && pose === 'sleeping');

  const bobY = idleBob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });
  const tailRotate = tailSwish.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-12deg'] });
  const eyeScaleY = blink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.1] });

  const runY = runBounce.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });
  const runRot = runTilt.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] });

  const breatheScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  const z1Y = zFloat.interpolate({ inputRange: [0, 1], outputRange: [4, -14] });
  const z1Opacity = zFloat.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.95, 0.7, 0] });
  const z1Scale = zFloat.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.15] });
  const z2Y = zFloat.interpolate({ inputRange: [0, 1], outputRange: [8, -10] });
  const z2Opacity = zFloat.interpolate({ inputRange: [0, 0.35, 0.85, 1], outputRange: [0, 0, 0.9, 0] });
  const z2Scale = zFloat.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.1] });

  if (!animated) {
    return (
      <View
        accessible={!decorative}
        accessibilityRole={decorative ? undefined : 'image'}
        accessibilityLabel={decorative ? undefined : LABELS[pose]}
        importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
        style={{ width: size, height }}
      >
        <Svg width={size} height={height} viewBox={box}>
          {pose === 'idle' ? (<><IdleBody /><IdleTail /><IdleEyes /></>) : pose === 'running' ? <RunningFox /> : (<><SleepingBody /><SleepingZs /></>)}
        </Svg>
      </View>
    );
  }

  return (
    <View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : LABELS[pose]}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      style={{ width: size, height }}
    >
      {pose === 'idle' && (
        <Animated.View style={{ width: size, height, transform: [{ translateY: bobY }] }}>
          <Svg width={size} height={height} viewBox={box}>
            <IdleBody />
          </Svg>
          {/* Tail overlay */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height, transform: [{ rotate: tailRotate }], transformOrigin: '56% 76%' } as any}>
            <Svg width={size} height={height} viewBox={box}>
              <IdleTail />
            </Svg>
          </Animated.View>
          {/* Eyes overlay (blink) */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height, transform: [{ scaleY: eyeScaleY }], transformOrigin: '50% 26%' } as any}>
            <Svg width={size} height={height} viewBox={box}>
              <IdleEyes />
            </Svg>
          </Animated.View>
        </Animated.View>
      )}

      {pose === 'running' && (
        <Animated.View style={{ width: size, height, transform: [{ translateY: runY }, { rotate: runRot }] }}>
          <Svg width={size} height={height} viewBox={box}>
            <RunningFox />
          </Svg>
        </Animated.View>
      )}

      {pose === 'sleeping' && (
        <Animated.View style={{ width: size, height, transform: [{ scale: breatheScale }], transformOrigin: '50% 90%' } as any}>
          <Svg width={size} height={height} viewBox={box}>
            <SleepingBody />
          </Svg>
          {/* Floating Zzz */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height, opacity: z1Opacity, transform: [{ translateY: z1Y }, { scale: z1Scale }] }}>
            <Svg width={size} height={height} viewBox={box}>
              <SvgText x={112} y={150} fill={FOX.teal} fontSize={14} fontWeight="500">z</SvgText>
            </Svg>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height, opacity: z2Opacity, transform: [{ translateY: z2Y }, { scale: z2Scale }] }}>
            <Svg width={size} height={height} viewBox={box}>
              <SvgText x={126} y={132} fill={FOX.teal} fontSize={14} fontWeight="500">Z</SvgText>
            </Svg>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

export default FoxMascot;
