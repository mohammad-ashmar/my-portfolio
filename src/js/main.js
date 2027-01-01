import { intro } from './intro.js';
import { initMenu } from './menu.js';

// First screen only. Everything that depends on scrolling arrives right after.
intro();
initMenu();
import('./scroll.js').then(({ init }) => init());
