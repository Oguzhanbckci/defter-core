import {
  SUPPORTED_PLUGIN_API_VERSION,
  type DefterPlugin,
  type PluginContext,
  type SlotRenderContext,
} from '../../plugin-api';
import styles from './PriorityDeadlinePlugin.module.css';

export type PriorityLevel = 'low' | 'medium' | 'high';
export type PriorityFilter = 'all' | PriorityLevel;
export type ScheduleSortMode = 'default' | 'priority' | 'dueDate';

export interface TaskScheduleMeta {
  priority?: PriorityLevel;
  dueDate?: string;
}

const META_KEY = 'task-meta';
const SEEDED_KEY = 'seeded';

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

const PRIORITY_BAR_COUNTS: Record<PriorityLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToIso(base: Date, days: number): string {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toLocalIsoDate(next);
}

function parseLocalIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function diffDaysFromToday(dueIso: string, now: Date = new Date()): number | null {
  const due = parseLocalIsoDate(dueIso);
  if (!due) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export interface DueDescription {
  label: string;
  tone: 'plain' | 'soon' | 'overdue' | 'completed';
  days: number;
}

export function describeDueDate(
  dueIso: string,
  completed: boolean,
  now: Date = new Date(),
): DueDescription | null {
  const days = diffDaysFromToday(dueIso, now);
  if (days === null) return null;

  let label: string;
  if (days < 0) {
    label = `${Math.abs(days)} gün gecikti`;
  } else if (days === 0) {
    label = 'Bugün';
  } else if (days === 1) {
    label = 'Yarın';
  } else {
    label = `${days} gün kaldı`;
  }

  if (completed) {
    return { label, tone: 'completed', days };
  }
  if (days < 0) {
    return { label, tone: 'overdue', days };
  }
  if (days <= 3) {
    return { label, tone: 'soon', days };
  }
  return { label, tone: 'plain', days };
}

function PriorityBars({ level }: { level: PriorityLevel }) {
  const count = PRIORITY_BAR_COUNTS[level];
  return (
    <span className={styles.marginMarks} title={`Öncelik: ${PRIORITY_LABELS[level]}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <span key={idx} className={styles.markBar} aria-hidden="true" />
      ))}
      <span className={styles.srOnly}>{PRIORITY_LABELS[level]} öncelik</span>
    </span>
  );
}

function DueBadge({ description }: { description: DueDescription }) {
  const toneClass =
    description.tone === 'overdue'
      ? styles.dueOverdue
      : description.tone === 'soon'
        ? styles.dueSoon
        : description.tone === 'completed'
          ? styles.dueCompleted
          : styles.duePlain;

  return <span className={`${styles.dueText} ${toneClass}`}>{description.label}</span>;
}

/**
 * Görevlere düşük/orta/yüksek öncelik, son tarih, sıralama/filtreleme ve yaklaşan tarihler
 * özeti ekleyen eklenti. Çekirdek veri şemasını değiştirmeden ScopedStorage içinde saklama yapar.
 */
export function createPriorityDeadlinePlugin(): DefterPlugin {
  let priorityFilter: PriorityFilter = 'all';
  let sortMode: ScheduleSortMode = 'default';

  return {
    manifest: {
      id: 'priority-deadline-plugin',
      name: 'Öncelik ve Son Tarih',
      version: '1.0.0',
      apiVersion: SUPPORTED_PLUGIN_API_VERSION,
      description:
        'Görevlere düşük, orta ve yüksek öncelik ile son tarih atar; yaklaşan ve geciken işleri öne çıkarır.',
      ink: '#FFC62B',
      inkText: '#14213D',
      inkAccent: '#8F6500',
      slots: ['task.margin', 'task.meta', 'editor.fields', 'list.toolbar', 'today.aside'],
      defaultEnabled: true,
    },

    activate(context: PluginContext) {
      const { storage, workspace, events } = context;
      priorityFilter = 'all';
      sortMode = 'default';

      const isSeeded = storage.get<boolean>(SEEDED_KEY, false);
      if (!isSeeded && workspace.getItemById('task-rapor-teslim')) {
        const now = workspace.getNow();
        const seeded: Record<string, TaskScheduleMeta> = {};
        if (workspace.getItemById('task-rapor-teslim')) {
          seeded['task-rapor-teslim'] = { priority: 'high', dueDate: addDaysToIso(now, 2) };
        }
        if (workspace.getItemById('task-sunum-prova')) {
          seeded['task-sunum-prova'] = { priority: 'high', dueDate: addDaysToIso(now, 0) };
        }
        if (workspace.getItemById('task-uml-kontrol')) {
          seeded['task-uml-kontrol'] = { priority: 'medium', dueDate: addDaysToIso(now, -1) };
        }
        if (workspace.getItemById('task-git-etiket')) {
          seeded['task-git-etiket'] = { priority: 'low', dueDate: addDaysToIso(now, -2) };
        }
        storage.set(META_KEY, seeded);
        storage.set(SEEDED_KEY, true);
      }

      const getAllMeta = (): Record<string, TaskScheduleMeta> =>
        storage.get<Record<string, TaskScheduleMeta>>(META_KEY, {});
      const getMeta = (taskId: string): TaskScheduleMeta => getAllMeta()[taskId] ?? {};

      const setMeta = (taskId: string, patch: Partial<TaskScheduleMeta>): void => {
        const all = { ...getAllMeta() };
        const next: TaskScheduleMeta = { ...all[taskId], ...patch };
        if (!next.priority) delete next.priority;
        if (!next.dueDate) delete next.dueDate;
        if (!next.priority && !next.dueDate) {
          delete all[taskId];
        } else {
          all[taskId] = next;
        }
        try {
          storage.set(META_KEY, all);
        } catch {
          // Depolama hatası PluginManager tarafından üst uyarı bandına bildirilir.
        }
      };

      events.on('task:deleted', ({ itemId }) => {
        const all = getAllMeta();
        if (itemId in all) {
          const next = { ...all };
          delete next[itemId];
          try {
            storage.set(META_KEY, next);
          } catch {
            // Silme olayı temizliği başarısız olursa çekirdek etkilenmez.
          }
        }
      });

      context.registerTaskFilter('by-priority', (task) => {
        if (priorityFilter === 'all') return true;
        return getMeta(task.id).priority === priorityFilter;
      });

      context.registerTaskSorter('schedule-sort', (a, b) => {
        if (sortMode === 'default') return 0;

        if (sortMode === 'priority') {
          const metaA = getMeta(a.id).priority;
          const metaB = getMeta(b.id).priority;
          const rankA = metaA ? PRIORITY_RANK[metaA] : 99;
          const rankB = metaB ? PRIORITY_RANK[metaB] : 99;
          return rankA - rankB;
        }

        const now = workspace.getNow();
        const dueA = getMeta(a.id).dueDate;
        const dueB = getMeta(b.id).dueDate;
        const daysA = dueA ? (diffDaysFromToday(dueA, now) ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
        const daysB = dueB ? (diffDaysFromToday(dueB, now) ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
        return daysA - daysB;
      });

      context.registerSlot('task.margin', (ctx: SlotRenderContext) => {
        if (!ctx.task) return null;
        const priority = getMeta(ctx.task.id).priority;
        if (!priority) return null;
        return <PriorityBars level={priority} />;
      });

      context.registerSlot('task.meta', (ctx: SlotRenderContext) => {
        if (!ctx.task) return null;
        const dueDate = getMeta(ctx.task.id).dueDate;
        if (!dueDate) return null;
        const description = describeDueDate(dueDate, ctx.task.completed, workspace.getNow());
        if (!description) return null;
        return <DueBadge description={description} />;
      });

      context.registerSlot('list.toolbar', (ctx: SlotRenderContext) => {
        if (ctx.view !== 'tasks') return null;

        return (
          <div className={styles.toolbar} aria-label="Öncelik ve tarih araçları">
            <div className={styles.toolbarGroup} role="group" aria-label="Önceliğe göre filtrele">
              <span className={styles.toolbarLabel}>Öncelik:</span>
              {(
                [
                  ['all', 'Tümü'],
                  ['high', 'Yüksek'],
                  ['medium', 'Orta'],
                  ['low', 'Düşük'],
                ] as const
              ).map(([value, label]) => {
                const isActive = priorityFilter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    className={`${styles.filterBtn} ${isActive ? styles.filterBtnActive : ''}`}
                    aria-pressed={isActive}
                    onClick={() => {
                      priorityFilter = value;
                      context.notifyChange();
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className={styles.toolbarGroup}>
              <label htmlFor="plugin-schedule-sort" className={styles.toolbarLabel}>
                Sırala:
              </label>
              <select
                id="plugin-schedule-sort"
                aria-label="Görev sıralaması"
                value={sortMode}
                onChange={(event) => {
                  sortMode = event.target.value as ScheduleSortMode;
                  context.notifyChange();
                }}
                className={styles.sortSelect}
              >
                <option value="default">Varsayılan</option>
                <option value="priority">Önceliğe göre</option>
                <option value="dueDate">Son tarihe göre</option>
              </select>
            </div>
          </div>
        );
      });

      context.registerSlot('editor.fields', (ctx: SlotRenderContext) => {
        if (!ctx.task) return null;
        const taskId = ctx.task.id;
        const meta = getMeta(taskId);

        return (
          <div className={styles.editorSection} aria-label="Öncelik ve son tarih ayarları">
            <div className={styles.editorField}>
              <span className={styles.editorLabel}>Öncelik</span>
              <div className={styles.priorityRow} role="group" aria-label="Görev önceliği">
                <button
                  type="button"
                  className={`${styles.priorityOption} ${!meta.priority ? styles.priorityOptionActive : ''}`}
                  aria-pressed={!meta.priority}
                  onClick={() => setMeta(taskId, { priority: undefined })}
                >
                  Yok
                </button>
                {(['low', 'medium', 'high'] as const).map((level) => {
                  const isActive = meta.priority === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      className={`${styles.priorityOption} ${isActive ? styles.priorityOptionActive : ''}`}
                      aria-pressed={isActive}
                      onClick={() => setMeta(taskId, { priority: level })}
                    >
                      {PRIORITY_LABELS[level]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.editorField}>
              <label htmlFor={`due-date-${taskId}`} className={styles.editorLabel}>
                Son tarih
              </label>
              <div className={styles.dateRow}>
                <input
                  id={`due-date-${taskId}`}
                  type="date"
                  aria-label="Son tarih"
                  value={meta.dueDate ?? ''}
                  onChange={(event) =>
                    setMeta(taskId, { dueDate: event.target.value || undefined })
                  }
                  className={styles.dateInput}
                />
                {meta.dueDate && (
                  <button
                    type="button"
                    className={styles.clearDateBtn}
                    onClick={() => setMeta(taskId, { dueDate: undefined })}
                  >
                    Tarihi temizle
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      });

      context.registerSlot('today.aside', (ctx: SlotRenderContext) => {
        const now = workspace.getNow();
        const upcoming = workspace
          .getTasks()
          .filter((task) => !task.completed)
          .map((task) => {
            const dueDate = getMeta(task.id).dueDate;
            if (!dueDate) return null;
            const description = describeDueDate(dueDate, false, now);
            if (!description || description.days > 7) return null;
            return { task, description };
          })
          .filter((entry): entry is { task: NonNullable<typeof entry>['task']; description: DueDescription } => entry !== null)
          .sort((a, b) => a.description.days - b.description.days);

        if (upcoming.length === 0) return null;

        return (
          <div className={styles.asideBox} aria-label="Yaklaşan ve geciken son tarihler">
            <div className={styles.asideHeader}>
              <h3 className={styles.asideTitle}>Son tarihler</h3>
              <span className={styles.asideCount}>{upcoming.length}</span>
            </div>
            <ul className={styles.asideList}>
              {upcoming.map(({ task, description }) => (
                <li key={task.id} className={styles.asideRow}>
                  <button
                    type="button"
                    className={styles.asideBtn}
                    onClick={() => ctx.onSelectTask?.(task.id)}
                  >
                    <span className={styles.asideTaskTitle}>{task.title}</span>
                    <DueBadge description={description} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      });
    },

    deactivate() {
      priorityFilter = 'all';
      sortMode = 'default';
    },

    renderMarginPreview() {
      return <PriorityBars level="high" />;
    },

    renderPreview() {
      return <DueBadge description={{ label: '2 gün kaldı', tone: 'soon', days: 2 }} />;
    },
  };
}

export const priorityDeadlinePlugin = createPriorityDeadlinePlugin();
