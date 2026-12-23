export {
  PLUGIN_STATES_STORAGE_KEY,
  PluginManager,
  type PluginDescriptor,
  type PluginManagerSnapshot,
  type PluginStatus,
  type RenderedSlotItem,
  type RenderedSlotResult,
} from './PluginManager';
export { PluginRegistry, type RejectedPluginEntry } from './PluginRegistry';
export { PluginLifecycleError, PluginRegistrationError } from './errors';

export const PLUGIN_MANAGER_READY = true;
