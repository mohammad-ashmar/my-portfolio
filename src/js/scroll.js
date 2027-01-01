import { initFilter } from './filter.js';
import { initInquiry } from './inquiry.js';
import { initLanguage } from './language.js';
import { initMotion } from './motion.js';
import { initNavigation } from './navigation.js';

export function init() {
  initLanguage();
  initFilter();
  initInquiry();
  setTimeout(async () => {
    await initMotion();
    initNavigation();
  });
}
