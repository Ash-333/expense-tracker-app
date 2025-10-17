import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons, FontAwesome, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { spacing } from '../utils/theme';

interface CategoryIconProps {
  icon: string;
  iconFamily: string;
  color: string;
  size?: number;
  backgroundColor?: string;
}

const getIconComponent = (family: string) => {
  switch (family) {
    case 'MaterialCommunityIcons':
      return MaterialCommunityIcons;
    case 'FontAwesome':
      return FontAwesome;
    case 'FontAwesome5':
      return FontAwesome5;
    case 'MaterialIcons':
      return MaterialIcons;
    default:
      return MaterialCommunityIcons;
  }
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  iconFamily,
  color,
  size = 24,
  backgroundColor,
}) => {
  const IconComponent = getIconComponent(iconFamily);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: backgroundColor || color + '20',
          width: size * 2,
          height: size * 2,
        },
      ]}
    >
      <IconComponent name={icon as any} size={size} color={color} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
});