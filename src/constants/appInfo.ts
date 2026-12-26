declare const __APP_VERSION__: string | undefined;

export const APP_ID = 'ir.zavareh.soilnail';
export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';
