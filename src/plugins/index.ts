import type { DefterPlugin } from '../plugin-api';
import { legacyIncompatiblePlugin } from './legacyIncompatiblePlugin';
import {
  createPriorityDeadlinePlugin,
  priorityDeadlinePlugin,
} from './priority-deadline-plugin';
import { createTagPlugin, tagPlugin } from './tag-plugin';

export const BUILTIN_PLUGINS: readonly DefterPlugin[] = [
  tagPlugin,
  priorityDeadlinePlugin,
  legacyIncompatiblePlugin,
];

export {
  createPriorityDeadlinePlugin,
  createTagPlugin,
  legacyIncompatiblePlugin,
  priorityDeadlinePlugin,
  tagPlugin,
};
