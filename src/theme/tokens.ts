import { Dimensions } from 'react-native';

/** Design tokens copied from the Figma variables (light mode). */
const p = {
  teal50: '#e6f6f3', teal500: '#0e8f7e', teal600: '#0b7567', teal700: '#095c51',
  amber50: '#fff6e5', amber100: '#ffe8b8', amber500: '#f5a524', amber700: '#a66a08',
  gray0: '#ffffff', gray50: '#f7f8f8', gray100: '#eef0f0', gray200: '#dde1e1', gray400: '#9aa3a3', gray500: '#6f7a7a', gray600: '#4f5959', gray900: '#121717',
  red50: '#fdecec', red500: '#d93b3b', red700: '#a12626',
  green50: '#e8f6ec', green700: '#167040', blue50: '#e8f1fd', blue700: '#1f4fa3',
};

export const color = {
  page: p.gray50, surface: p.gray0, subtle: p.gray100,
  /** White text always goes on brandStrong (5.6:1), never on brand (4.0:1). */
  brand: p.teal500, brandStrong: p.teal600, brandPressed: p.teal700, brandSubtle: p.teal50,
  accent: p.amber500, accentSubtle: p.amber50,
  successSubtle: p.green50, warningSubtle: p.amber100, dangerSubtle: p.red50, infoSubtle: p.blue50, danger: p.red500, disabled: p.gray100,
  text: p.gray900, text2: p.gray600, text3: p.gray500, onBrand: p.gray0, textBrand: p.teal700,
  textSuccess: p.green700, textWarning: p.amber700, textDanger: p.red700, textInfo: p.blue700,
  border: p.gray200, borderStrong: p.gray400, borderBrand: p.teal500,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, input: 12, note: 14, lg: 16, xl: 24, full: 999 } as const;

export const font = {
  bn: 'BalooDa2_400Regular', bnMedium: 'BalooDa2_500Medium', bnSemi: 'BalooDa2_600SemiBold', bnBold: 'BalooDa2_700Bold',
  en: 'BricolageGrotesque_400Regular', enMedium: 'BricolageGrotesque_500Medium', enSemi: 'BricolageGrotesque_600SemiBold', enBold: 'BricolageGrotesque_700Bold',
} as const;
/** English words use Bricolage Grotesque in the same weight as the Bangla around them. */
export const latinOf: Record<string, string> = { [font.bn]: font.en, [font.bnMedium]: font.enMedium, [font.bnSemi]: font.enSemi, [font.bnBold]: font.enBold };

/**
 * Text and icons grow with the phone: 375 wide is 1x, a 412 wide Android phone is 1.1x.
 * The phone's own font-size setting is applied on top, up to MAX_FONT_SCALE so nothing gets cut.
 */
export const scale = Math.min(1.2, Math.max(0.95, Math.min(Dimensions.get('window').width, 480) / 375));
export const fit = (n: number) => Math.round(n * scale * 2) / 2;
export const MAX_FONT_SCALE = 1.3;
const text = (fontFamily: string, size: number, line: number) => ({ fontFamily, fontSize: fit(size), lineHeight: fit(line) });
export const type = {
  h1: text(font.bnBold, 32, 46), h2: text(font.bnSemi, 24, 36), h3: text(font.bnSemi, 20, 30),
  bodyL: text(font.bn, 18, 28), body: text(font.bn, 16.5, 26), bodyStrong: text(font.bnSemi, 16.5, 25),
  small: text(font.bn, 15, 23), smallStrong: text(font.bnSemi, 15, 23), caption: text(font.bnMedium, 13, 19), button: text(font.bnSemi, 16.5, 24),
} as const;

export const shadow = { boxShadow: '0px 4px 12px rgba(18,23,23,0.10)' } as const;
export const shadowSm = { boxShadow: '0px 1px 3px rgba(18,23,23,0.09)' } as const;
export const shadowLg = { boxShadow: '0px 12px 28px rgba(18,23,23,0.16)' } as const;
