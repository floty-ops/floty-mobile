import React from 'react';
import {useTheme} from '../contexts/ThemeContext';
import FlotyIcon from '../assets/floty-icon.svg';

interface FlotyLogoProps {
  size?: number;
  color?: string;
}

const FlotyLogo: React.FC<FlotyLogoProps> = ({
  size = 120,
  color,
}) => {
  const {colors, isDark} = useTheme();

  // Use provided color or default based on theme
  const logoColor = color || (isDark ? '#ffffff' : colors.primary);

  return (
    <FlotyIcon
      width={size}
      height={size}
      fill={logoColor}
    />
  );
};

export default FlotyLogo; 