import type { DefterPlugin } from '../plugin-api';
import { faultyRenderDemoPlugin } from './faultyRenderDemoPlugin';
import { legacyIncompatiblePlugin } from './legacyIncompatiblePlugin';
import {
  createPriorityDeadlinePlugin,
  priorityDeadlinePlugin,
} from './priority-deadline-plugin';
import { createTagPlugin, tagPlugin } from './tag-plugin';

export const BUILTIN_PLUGINS: readonly DefterPlugin[] = [
  tagPlugin,
  priorityDeadlinePlugin,
  faultyRenderDemoPlugin,
  legacyIncompatiblePlugin,
];

export {
  createPriorityDeadlinePlugin,
  createTagPlugin,
  faultyRenderDemoPlugin,
  legacyIncompatiblePlugin,
  priorityDeadlinePlugin,
  tagPlugin,
};
