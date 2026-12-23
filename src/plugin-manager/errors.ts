export class PluginRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PluginRegistrationError';
  }
}

export class PluginLifecycleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PluginLifecycleError';
  }
}
