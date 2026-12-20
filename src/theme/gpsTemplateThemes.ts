export type GpsTemplateTheme = {
  background: string;
  star: string;
  accent: string;
  secondaryAccent: string;
  text: string;
};

export const GPS_TEMPLATE_THEMES = {
  "navy-tech": {
    background: "#061126",
    star: "#eaf6ff",
    accent: "#168bff",
    secondaryAccent: "#00e5ff",
    text: "#ffffff",
  },
  "black-gold": {
    background: "#090806",
    star: "#ffe2a3",
    accent: "#d79b32",
    secondaryAccent: "#f2c66d",
    text: "#fff4dc",
  },
} as const satisfies Record<string, GpsTemplateTheme>;

export type GpsTemplateThemeName = keyof typeof GPS_TEMPLATE_THEMES;
