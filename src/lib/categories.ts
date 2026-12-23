// In its own file, so the form in the browser does not load Zod just for these four words.
export const CATEGORIES = ['sensor', 'actuator', 'controller', 'connector'] as const
export type Category = (typeof CATEGORIES)[number]
