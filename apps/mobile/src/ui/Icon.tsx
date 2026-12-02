import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@vibe/shared';

export type IconName =
  | 'home'
  | 'explore'
  | 'bookmark'
  | 'bookmarkFilled'
  | 'profile'
  | 'search'
  | 'back'
  | 'close'
  | 'plus'
  | 'pose'
  | 'reel'
  | 'outfit'
  | 'thumbUp'
  | 'thumbDown'
  | 'copy'
  | 'chevron'
  | 'filter'
  | 'share';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

/** Line icons from the design prototype (24×24 grid). Decorative: label the button, not the icon. */
export function Icon({ name, size = 24, color = colors.text, strokeWidth = 2 }: Props) {
  const p = {
    stroke: color,
    strokeWidth,
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  const filled = name === 'bookmarkFilled';
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {name === 'home' && <Path {...p} d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />}
      {name === 'explore' && (
        <>
          <Circle {...p} cx={12} cy={12} r={9} />
          <Path {...p} d="M15.5 8.5l-2 5-5 2 2-5z" />
        </>
      )}
      {(name === 'bookmark' || filled) && (
        <Path {...p} fill={filled ? color : 'none'} d="M6 3h12v18l-6-4-6 4z" />
      )}
      {name === 'profile' && (
        <>
          <Circle {...p} cx={12} cy={8} r={4} />
          <Path {...p} d="M4 21c1-4 4-6 8-6s7 2 8 6" />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle {...p} cx={11} cy={11} r={7} />
          <Path {...p} d="M20 20l-4-4" />
        </>
      )}
      {name === 'back' && <Path {...p} d="M15 5l-7 7 7 7" />}
      {name === 'chevron' && <Path {...p} d="M9 5l7 7-7 7" />}
      {name === 'close' && <Path {...p} d="M6 6l12 12M18 6L6 18" />}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'pose' && (
        <>
          <Circle {...p} cx={12} cy={5} r={2.5} />
          <Path {...p} d="M12 8v7M8 11l4-2 4 2M10 21l2-6 2 6" />
        </>
      )}
      {name === 'reel' && (
        <>
          <Rect {...p} x={3} y={6} width={13} height={12} rx={2} />
          <Path {...p} d="M16 10l5-3v10l-5-3z" />
        </>
      )}
      {name === 'outfit' && <Path {...p} d="M8 3l4 3 4-3 4 4-3 3v11H7V10L4 7z" />}
      {name === 'thumbUp' && (
        <Path
          {...p}
          d="M7 10v11H3V10zM7 10l4-7c1.5 0 2.5 1 2.5 2.5L13 9h6a2 2 0 012 2.3l-1.3 7.5A2 2 0 0117.7 21H7"
        />
      )}
      {name === 'thumbDown' && (
        <Path
          {...p}
          d="M7 14V3H3v11zM7 14l4 7c1.5 0 2.5-1 2.5-2.5L13 15h6a2 2 0 002-2.3l-1.3-7.5A2 2 0 0017.7 3H7"
        />
      )}
      {name === 'copy' && (
        <>
          <Rect {...p} x={9} y={9} width={12} height={12} rx={2} />
          <Path {...p} d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" />
        </>
      )}
      {name === 'filter' && <Path {...p} d="M4 6h16M7 12h10M10 18h4" />}
      {name === 'share' && <Path {...p} d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" />}
    </Svg>
  );
}
