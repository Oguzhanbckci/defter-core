import { Fragment, type CSSProperties } from 'react';
import type { ExtensionSlotName } from '../plugin-api';
import type { RenderedSlotResult } from '../plugin-manager';
import styles from './SlotFrame.module.css';

interface SlotFrameProps {
  name: ExtensionSlotName;
  showSlots: boolean;
  result: RenderedSlotResult;
  inline?: boolean;
}

/**
 * Arayüz genişletme yuvası çerçevesi.
 * Her eklentinin çıktısı kendi manifest.ink rengiyle (--plugin-ink) çizilir.
 * "Yuvaları göster" açık olduğunda yuva kesik çizgi ve teknik adıyla çerçevelenir.
 */
export function SlotFrame({ name, showSlots, result, inline = false }: SlotFrameProps) {
  const hasContent = result.items.length > 0;

  if (!hasContent && !showSlots) {
    return null;
  }

  const renderedItems = result.items.map((item, idx) => (
    <Fragment key={`${item.pluginId}-${idx}`}>
      <span
        className={styles.pluginLayer}
        data-plugin-id={item.pluginId}
        style={{ '--plugin-ink': item.ink, color: item.ink } as CSSProperties}
      >
        {item.content}
      </span>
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
