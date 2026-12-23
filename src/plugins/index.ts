import type { DefterPlugin } from '../plugin-api';
import { legacyIncompatiblePlugin } from './legacyIncompatiblePlugin';

export const BUILTIN_PLUGINS: readonly DefterPlugin[] = [legacyIncompatiblePlugin];

export { legacyIncompatiblePlugin };
