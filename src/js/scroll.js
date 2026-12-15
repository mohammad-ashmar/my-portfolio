import { initLanguage } from './language.js';
import { initMotion } from './motion.js';
import { initNavigation } from './navigation.js';

export function init() {
  initLanguage();
  setTimeout(async () => {
    await initMotion();
    initNavigation();
  });
}
