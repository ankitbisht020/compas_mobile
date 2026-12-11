import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';

import { Colors } from '@/constants/theme';

/**
 * Line icons drawn on a 24×24 grid with a 2px stroke, matching the outline style
 * used throughout the Compass designs.
 */
const ICONS = {
  'chevron-left': <Path d="M15 18l-6-6 6-6" />,
  'chevron-right': <Path d="M9 18l6-6-6-6" />,
  'chevron-down': <Path d="M6 9l6 6 6-6" />,
  close: <Path d="M18 6L6 18M6 6l12 12" />,
  check: <Path d="M20 6L9 17l-5-5" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  search: (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-3.5-3.5" />
    </>
  ),
  sliders: (
    <>
      <Path d="M4 8h10M18 8h2M4 16h2M10 16h10" />
      <Circle cx={16} cy={8} r={2} />
      <Circle cx={8} cy={16} r={2} />
    </>
  ),
  smartphone: (
    <>
      <Rect x={6} y={2} width={12} height={20} rx={2} />
      <Path d="M12 18h.01" />
    </>
  ),
  mail: (
    <>
      <Rect x={3} y={5} width={18} height={14} rx={2} />
      <Path d="M3 7l9 6 9-6" />
    </>
  ),
  message: <Path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.7A8.4 8.4 0 1 1 21 11.5z" />,
  'message-square': <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  'map-pin': (
    <>
      <Path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
      <Circle cx={12} cy={10} r={3} />
    </>
  ),
  mountain: <Path d="M3 19l6-9 4 5 3-3 5 7H3z" />,
  calendar: (
    <>
      <Rect x={3} y={5} width={18} height={16} rx={2} />
      <Path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  snowflake: <Path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5L4.9 17.5" />,
  venus: (
    <>
      <Circle cx={12} cy={9} r={6} />
      <Path d="M12 15v7M9 19h6" />
    </>
  ),
  backpack: (
    <>
      <Path d="M5 20V10a7 7 0 0 1 14 0v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" />
      <Path d="M9 3.5V3a3 3 0 0 1 6 0v.5M8 14h8M8 18h8" />
    </>
  ),
  compass: (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z" />
    </>
  ),
  briefcase: (
    <>
      <Rect x={3} y={7} width={18} height={13} rx={2} />
      <Path d="M9 7V4h6v3" />
    </>
  ),
  heart: (
    <Path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />
  ),
  user: (
    <>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  users: (
    <>
      <Circle cx={9} cy={8} r={4} />
      <Path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3" />
    </>
  ),
  share: <Path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />,
  star: <Path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />,
  bus: (
    <>
      <Rect x={4} y={3} width={16} height={15} rx={3} />
      <Path d="M4 11h16M8 18v3M16 18v3M8 14.5h.01M16 14.5h.01" />
    </>
  ),
  'shield-check': (
    <>
      <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <Path d="M9 12l2 2 4-4" />
    </>
  ),
  camera: (
    <>
      <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <Circle cx={12} cy={13} r={4} />
    </>
  ),
  trash: <Path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />,
  shield: <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  timer: (
    <>
      <Circle cx={12} cy={13} r={8} />
      <Path d="M12 9v4l2 2M10 2h4" />
    </>
  ),
  alert: (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M12 7v6M12 16.5h.01" />
    </>
  ),
  lock: (
    <>
      <Rect x={4} y={11} width={16} height={10} rx={2} />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  download: (
    <>
      <Path d="M12 3v12M7 10l5 5 5-5" />
      <Path d="M5 21h14" />
    </>
  ),
  help: (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
    </>
  ),
  card: (
    <>
      <Rect x={2} y={5} width={20} height={14} rx={2} />
      <Path d="M2 10h20" />
    </>
  ),
  phone: (
    <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
  ),
  'badge-check': (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Polyline points="8 12 11 15 16 9" />
    </>
  ),
  logout: <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  clock: (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M12 6v6l4 2" />
    </>
  ),
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
  /** Fill the shape with the icon colour (used for the filled heart and star). */
  filled?: boolean;
};

export function Icon({ name, size = 20, color = Colors.text, strokeWidth = 1.8, filled }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {ICONS[name]}
    </Svg>
  );
}
