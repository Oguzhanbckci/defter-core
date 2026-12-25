import { Fragment, type CSSProperties } from 'react';
import type { ExtensionSlotName } from '../plugin-api';
import type { RenderedSlotResult } from '../plugin-manager';
import { SlotErrorBoundary } from './SlotErrorBoundary';
import styles from './SlotFrame.module.css';

interface SlotFrameProps {
  name: ExtensionSlotName;
  showSlots: boolean;
  result: RenderedSlotResult;
  inline?: boolean;
  onRenderError?: (pluginId: string, message: string) => void;
}

/**
 * Arayüz genişletme yuvası çerçevesi.
 * Her eklentinin çıktısı kendi manifest.ink rengiyle (--plugin-ink) çizilir
 * ve SlotErrorBoundary ile çalışma zamanı render hatalarından yalıtılır.
 * "Yuvaları göster" açık olduğunda yuva kesik çizgi ve teknik adıyla çerçevelenir.
 */
export function SlotFrame({
  name,
  showSlots,
  result,
  inline = false,
  onRenderError,
}: SlotFrameProps) {
  const hasContent = result.items.length > 0;

  if (!hasContent && !showSlots) {
    return null;
  }

  const renderedItems = result.items.map((item, idx) => (
    <Fragment key={`${item.pluginId}-${idx}`}>
      <SlotErrorBoundary
        pluginId={item.pluginId}
        pluginName={item.pluginName}
        slotName={name}
        onRenderError={onRenderError}
      >
        <span
          className={styles.pluginLayer}
          data-plugin-id={item.pluginId}
          style={
            {
              '--plugin-ink': item.ink,
              '--plugin-ink-text': item.inkText,
              '--plugin-accent': item.inkAccent,
              color: item.inkAccent,
            } as CSSProperties
          }
        >
          {item.content}
        </span>
      </SlotErrorBoundary>
    </Fragment>
  ));

  if (!showSlots) {
    return inline ? (
      <span className={styles.plainInline}>{renderedItems}</span>
    ) : (
      <div className={styles.plainBlock}>{renderedItems}</div>
    );
  }

  const label =
    result.pluginNames.length > 0
      ? `${name} ← ${result.pluginNames.join(', ')}`
      : `${name} · boş`;

  if (inline) {
    return (
      <span className={styles.inlineFrame} data-slot={name}>
        {renderedItems}
        <span className={styles.slotTag}>{label}</span>
      </span>
    );
  }

  return (
    <div className={styles.frame} data-slot={name}>
      <span className={`${styles.slotTag} ${styles.blockHeader}`}>{label}</span>
      {renderedItems}
    </div>
  );
}
