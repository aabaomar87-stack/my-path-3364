// تحميل Playwright: من المشروع إن وُجد، وإلا من التثبيت العام (NODE_PATH)
import { createRequire } from 'node:module';
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); }
export const { chromium, devices } = pw;
