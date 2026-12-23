import type { ReactNode } from 'react';
import styles from './SlotFrame.module.css';

export type ExtensionSlotName =
  | 'task.margin'
  | 'task.meta'
  | 'note.meta'
  | 'editor.fields'
  | 'list.toolbar'
  | 'today.aside';

interface SlotFrameProps {
  name: ExtensionSlotName;
  showSlots: boolean;
  pluginLabels?: string[];
  inline?: boolean;
  children?: ReactNode;
}

/**
 * Arayüz genişletme yuvası çerçevesi.
 * "Yuvaları göster" açık olduğunda her yuva kesik çizgi ve teknik adıyla belirginleşir.
 */
export function SlotFrame({
  name,
  showSlots,
  pluginLabels = [],
  inline = false,
  children,
}: SlotFrameProps) {
  const hasContent = Boolean(children);

  if (!hasContent && !showSlots) {
    return null;
  }

  if (!showSlots) {
    return inline ? <span className={styles.plainInline}>{children}</span> : <>{children}</>;
  }

  const label =
    pluginLabels.length > 0 ? `${name} ← ${pluginLabels.join(', ')}` : `${name} · boş`;

  if (inline) {
    return (
      <span className={styles.inlineFrame} data-slot={name}>
        {children}
        <span className={styles.slotTag}>{label}</span>
      </span>
    );
  }

  return (
    <div className={styles.frame} data-slot={name}>
      <span className={`${styles.slotTag} ${styles.blockHeader}`}>{label}</span>
      {children}
    </div>
  );
}
