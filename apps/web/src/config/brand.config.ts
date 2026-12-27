import type { CoreNodeType } from '@mochiflow/skill-engine';

export interface BrandConfig {
  appName: string;
  mascotName: string;
  tagline: {
    vi: string;
    en: string;
  };
  palette: {
    light: {
      bgCanvas: string;
      surface: string;
      surfaceSoft: string;
      borderSubtle: string;
      inkPrimary: string;
      inkSecondary: string;
      accentPrimary: string;
      nodes: Record<CoreNodeType, string>;
    };
    darkPlaceholder: {
      bgCanvas: string;
      surface: string;
      surfaceSoft: string;
      borderSubtle: string;
      inkPrimary: string;
      inkSecondary: string;
      accentPrimary: string;
    };
  };
}

export const brandConfig: BrandConfig = {
  appName: 'MochiFlow',
  mascotName: 'Mochi',
  tagline: {
    vi: 'Biến việc lặp lại thành bí kíp AI .md dễ thương',
    en: 'Turn repetitive workflows into cozy AI .md playbooks',
  },
  palette: {
    light: {
      bgCanvas: '#FFFBF5',
      surface: '#FFFFFF',
      surfaceSoft: '#FFF4E6',
      borderSubtle: '#EFE6DA',
      inkPrimary: '#2D2A32',
      inkSecondary: '#5C5566',
      accentPrimary: '#6551D6',
      nodes: {
        start: '#A7F3D0',
        ask_input: '#BAE6FD',
        ai_action: '#DDD6FE',
        condition: '#FED7AA',
        loop: '#FEF08A',
        end: '#FECDD3',
      },
    },
    darkPlaceholder: {
      bgCanvas: '#1F1B2E',
      surface: '#2A253D',
      surfaceSoft: '#352E4D',
      borderSubtle: '#433A60',
      inkPrimary: '#F7F3FF',
      inkSecondary: '#C8C0DA',
      accentPrimary: '#A594FF',
    },
  },
};
