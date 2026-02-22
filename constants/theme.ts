export type Theme = {
  colors: {
    primary: string;
    white: string;
    staticWhite: string;
    black: string;
    gray: string;
    grayLight: string;
    grayDark: string;
    grayLighter: string;
    grayDarker: string;
    grayDarkest: string;
    grayLightest: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    textPrimary: string;
    border: string;
    error: string;
    success: string;
    warning: string;
    lightBlue: string;
    secondaryGreen: string;
    staticBlack: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
    full: number;
  };
};

export const lightTheme: Theme = {
  colors: {
    primary: '#0F4BFF',
    secondary: '#10B981',
    background: '#F8F9FA',
    surface: '#FFFFFF',
    text: '#333333',
    textSecondary: '#666666',
    textPrimary: '#111827',
    gray: '#9CA3AF',
    grayLight: '#D1D5DB',
    grayDark: '#6B7280',
    grayLighter: '#F9FAFB',
    grayDarker: '#374151',
    grayDarkest: '#1F2937',
    grayLightest: '#F3F4F6',
    white: '#FFFFFF',
    black: '#000000',
    border: '#E5E7EB',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    lightBlue: '#DBE4F3',
    secondaryGreen: '#34A853',
    staticWhite: '#FFFFFF',
    staticBlack: '#000000',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 16,
    full: 9999,
  },
};

export const darkTheme: Theme = {
  colors: {
    primary: '#3B82F6',
    secondary: '#34D399',
    background: '#111827',
    surface: '#1F2937',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    textPrimary: '#F3F4F6',
    gray: '#6B7280',
    grayLight: '#4B5563',
    grayDark: '#374151',
    grayLighter: '#374151',
    grayDarker: '#1F2937',
    grayDarkest: '#111827',
    grayLightest: '#374151',
    white: '#111827',
    black: '#fff',
    border: '#374151',
    error: '#EF4444',
    success: '#34D399',
    warning: '#F59E0B',
    lightBlue: '#DBE4F3',
    secondaryGreen: '#34A853',
    staticWhite: '#FFFFFF',
    staticBlack: '#000000',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 16,
    full: 9999,
  },
};