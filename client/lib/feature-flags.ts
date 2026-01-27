export const FeatureFlags = {
  PDF_VIEWER_ENABLED: true,
  RADIAL_MENU_ENABLED: false,
  MULTI_PAGE_PDF: true,
  OFFLINE_SYNC_ENABLED: true,
};

export function isFeatureEnabled(feature: keyof typeof FeatureFlags): boolean {
  return FeatureFlags[feature];
}
