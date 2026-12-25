import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { ExtensionSlotName } from '../plugin-api';
import { AlertIcon } from './icons';
import styles from './SlotFrame.module.css';

interface SlotErrorBoundaryProps {
  pluginId: string;
  pluginName: string;
  slotName: ExtensionSlotName;
  onRenderError?: (pluginId: string, message: string) => void;
  children: ReactNode;
}

interface SlotErrorBoundaryState {
  errorMessage: string | null;
}

/**
 * Her eklenti yuvası çıktısını sarmalayan React Error Boundary.
 * Bir eklenti render sırasında istisna fırlatırsa çekirdek arayüz ve diğer eklentiler
 * çalışmaya devam eder; yalnızca hatalı eklentinin çıktısı uyarı kutusuna düşer.
 */
export class SlotErrorBoundary extends Component<
  SlotErrorBoundaryProps,
  SlotErrorBoundaryState
> {
  state: SlotErrorBoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: Error): SlotErrorBoundaryState {
    return { errorMessage: error?.message || 'Bilinmeyen bileşen hatası.' };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    this.props.onRenderError?.(
      this.props.pluginId,
      error?.message || 'Bilinmeyen bileşen hatası.',
    );
  }

  render(): ReactNode {
    if (this.state.errorMessage !== null) {
      return (
        <span
          role="alert"
          className={styles.slotCrashBox}
          data-crashed-plugin={this.props.pluginId}
        >
          <AlertIcon />
          <span>
            {this.props.pluginName} ({this.props.slotName}) hatası yalıtıldı:{' '}
            {this.state.errorMessage}
          </span>
        </span>
      );
    }
    return this.props.children;
  }
}
