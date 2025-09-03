import { Platform } from 'react-native';

export interface ShadowProps {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
}

export const createShadow = (props: ShadowProps) => {
  if (Platform.OS === 'web') {
    const {
      shadowColor = '#000',
      shadowOffset = { width: 0, height: 2 },
      shadowOpacity = 0.1,
      shadowRadius = 4,
    } = props;

    const offsetX = shadowOffset.width;
    const offsetY = shadowOffset.height;
    const blur = shadowRadius;
    const alpha = shadowOpacity;

    // Convert hex color to rgba if needed
    let color = shadowColor;
    if (shadowColor.startsWith('#')) {
      const hex = shadowColor.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      color = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    return {
      boxShadow: `${offsetX}px ${offsetY}px ${blur}px ${color}`,
    };
  }

  // For iOS and Android, return the original shadow props
  return props;
};
