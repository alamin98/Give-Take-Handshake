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
  en: 'BricolageGrotesque_600SemiBold', enBold: 'BricolageGrotesque_700Bold',
} as const;

export const type = {
  h1: { fontFamily: font.bnBold, fontSize: 32, lineHeight: 46 },
  h2: { fontFamily: font.bnSemi, fontSize: 24, lineHeight: 36 },
  h3: { fontFamily: font.bnSemi, fontSize: 20, lineHeight: 30 },
  bodyL: { fontFamily: font.bn, fontSize: 18, lineHeight: 30 },
  body: { fontFamily: font.bn, fontSize: 16, lineHeight: 28 },
  bodyStrong: { fontFamily: font.bnSemi, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.bn, fontSize: 14, lineHeight: 24 },
  smallStrong: { fontFamily: font.bnSemi, fontSize: 14, lineHeight: 24 },
  caption: { fontFamily: font.bnMedium, fontSize: 12, lineHeight: 20 },
  button: { fontFamily: font.bnSemi, fontSize: 16, lineHeight: 24 },
} as const;

export const shadow = { boxShadow: '0px 4px 12px rgba(18,23,23,0.08)' } as const;
