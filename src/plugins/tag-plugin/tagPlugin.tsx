import { useState, type FormEvent } from 'react';
import {
  SUPPORTED_PLUGIN_API_VERSION,
  type DefterPlugin,
  type PluginContext,
  type SlotRenderContext,
} from '../../plugin-api';
import styles from './TagPlugin.module.css';

const CATALOG_KEY = 'catalog';
const ASSIGNMENTS_KEY = 'assignments';
const SEEDED_KEY = 'seeded';

const DEFAULT_CATALOG = ['okul', 'rapor', 'sunum', 'mimari'];
const DEFAULT_ASSIGNMENTS: Record<string, string[]> = {
  'task-rapor-teslim': ['okul', 'rapor'],
  'task-sunum-prova': ['okul', 'sunum'],
  'task-uml-kontrol': ['mimari', 'rapor'],
  'note-mimari-ders': ['mimari', 'okul'],
  'note-demo-akisi': ['sunum'],
};

const MAX_TAG_LENGTH = 28;

export function normalizeTag(raw: string): string {
  return raw
    .toLocaleLowerCase('tr-TR')
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9çğıöşü_-]/g, '')
    .slice(0, MAX_TAG_LENGTH);
}

interface TagStoreActions {
  getCatalog: () => string[];
  getTagsForItem: (itemId: string) => string[];
  assignTag: (itemId: string, rawTag: string) => { ok: boolean; error?: string };
  detachTag: (itemId: string, tag: string) => void;
  deleteTagGlobally: (tag: string) => void;
  getActiveFilter: (scope: 'tasks' | 'notes') => string | null;
  setActiveFilter: (scope: 'tasks' | 'notes', tag: string | null) => void;
}

interface TagEditorFieldsProps {
  itemId: string;
  itemKindLabel: string;
  actions: TagStoreActions;
}

function TagEditorFields({ itemId, itemKindLabel, actions }: TagEditorFieldsProps) {
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  const catalog = actions.getCatalog();
  const assigned = actions.getTagsForItem(itemId);
  const available = catalog.filter((tag) => !assigned.includes(tag));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const res = actions.assignTag(itemId, draft);
    if (!res.ok) {
      setLocalError(res.error ?? null);
      return;
    }
    setDraft('');
    setLocalError(null);
  }

  return (
    <div className={styles.editorSection} aria-label="Etiket yönetimi">
      <div className={styles.editorHeader}>
        <span className={styles.editorTitle}>Etiketler</span>
        {catalog.length > 0 && (
          <button
            type="button"
            className={styles.manageToggleBtn}
            aria-expanded={manageOpen}
            onClick={() => setManageOpen((prev) => !prev)}
          >
            {manageOpen ? 'Yönetimi kapat' : 'Etiketleri yönet'}
          </button>
        )}
      </div>

      <div className={styles.tagRow}>
        {assigned.length === 0 ? (
          <p className={styles.emptyHint}>Bu {itemKindLabel} için henüz etiket eklenmedi.</p>
        ) : (
          assigned.map((tag) => (
            <button
              key={tag}
              type="button"
              className={styles.assignedTagBtn}
              aria-label={`#${tag} etiketini kaldır`}
              onClick={() => actions.detachTag(itemId, tag)}
            >
              <span>#{tag}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))
        )}
      </div>

      {available.length > 0 && (
        <div className={styles.tagRow} aria-label="Hızlı etiket ekleme">
          {available.map((tag) => (
            <button
              key={tag}
              type="button"
              className={styles.quickAddBtn}
              aria-label={`#${tag} etiketini ekle`}
              onClick={() => {
                actions.assignTag(itemId, tag);
                setLocalError(null);
              }}
            >
              + #{tag}
            </button>
          ))}
        </div>
      )}

      <form className={styles.addForm} onSubmit={handleSubmit} noValidate>
        <input
          type="text"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (localError) setLocalError(null);
          }}
          placeholder="Yeni etiket (örn. vize)"
          aria-label="Yeni etiket adı"
          className={styles.addInput}
        />
        <button type="submit" className={styles.addSubmitBtn}>
          Etiket ekle
        </button>
      </form>

      {localError && (
        <p className={styles.inlineError} role="alert">
          {localError}
        </p>
      )}

      {manageOpen && catalog.length > 0 && (
        <div className={styles.manageBox} aria-label="Katalog etiket yönetimi">
          <p className={styles.manageHelp}>
            Bir etiketi katalogdan silmek, bağlı olduğu tüm görev ve notlardan kaldırır.
          </p>
          {catalog.map((tag) => (
            <div key={tag} className={styles.manageItem}>
              <span className={styles.underlinedTag}>#{tag}</span>
              <button
                type="button"
                className={styles.deleteCatalogBtn}
                aria-label={`#${tag} etiketini katalogdan sil`}
                onClick={() => actions.deleteTagGlobally(tag)}
              >
                Sil
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Görev ve notlara çoklu etiket ekleme, katalog yönetimi ve etikete göre filtreleme sağlayan eklenti.
 * Çekirdek koda dokunmadan yalnızca PluginContract yuvaları ve ScopedStorage üzerinden çalışır.
 */
export function createTagPlugin(): DefterPlugin {
  let activeTaskFilter: string | null = null;
  let activeNoteFilter: string | null = null;

  return {
    manifest: {
      id: 'tag-plugin',
      name: 'Etiketler',
      version: '1.0.0',
      apiVersion: SUPPORTED_PLUGIN_API_VERSION,
      description:
        'Not ve görevlere çoklu etiket ekler, katalog yönetimi ve etikete göre filtreleme sağlar.',
      ink: '#BCD4EE',
      inkText: '#14213D',
      inkAccent: '#14213D',
      slots: ['task.meta', 'note.meta', 'editor.fields', 'list.toolbar'],
      defaultEnabled: true,
    },

    activate(context: PluginContext) {
      const { storage, workspace, events } = context;
      activeTaskFilter = null;
      activeNoteFilter = null;

      const isSeeded = storage.get<boolean>(SEEDED_KEY, false);
      if (!isSeeded && workspace.getItemById('task-rapor-teslim')) {
        storage.set(CATALOG_KEY, [...DEFAULT_CATALOG]);
        const seededAssignments: Record<string, string[]> = {};
        for (const [id, tags] of Object.entries(DEFAULT_ASSIGNMENTS)) {
          if (workspace.getItemById(id)) {
            seededAssignments[id] = [...tags];
          }
        }
        storage.set(ASSIGNMENTS_KEY, seededAssignments);
        storage.set(SEEDED_KEY, true);
      }

      const getCatalog = (): string[] => storage.get<string[]>(CATALOG_KEY, []);
      const getAssignments = (): Record<string, string[]> =>
        storage.get<Record<string, string[]>>(ASSIGNMENTS_KEY, {});
      const getTagsForItem = (itemId: string): string[] => getAssignments()[itemId] ?? [];

      const assignTag = (itemId: string, rawTag: string): { ok: boolean; error?: string } => {
        const normalized = normalizeTag(rawTag);
        if (!normalized) {
          return { ok: false, error: 'Geçerli bir etiket adı girin.' };
        }

        try {
          const catalog = [...getCatalog()];
          if (!catalog.includes(normalized)) {
            catalog.push(normalized);
            storage.set(CATALOG_KEY, catalog);
          }

          const assignments = { ...getAssignments() };
          const current = [...(assignments[itemId] ?? [])];
          if (!current.includes(normalized)) {
            current.push(normalized);
            assignments[itemId] = current;
            storage.set(ASSIGNMENTS_KEY, assignments);
          }
          return { ok: true };
        } catch {
          // Depolama hatası PluginManager tarafından üst uyarı bandına bildirilir.
          return { ok: false };
        }
      };

      const detachTag = (itemId: string, tag: string): void => {
        const assignments = { ...getAssignments() };
        const current = assignments[itemId];
        if (!current) return;
        const next = current.filter((t) => t !== tag);
        if (next.length > 0) {
          assignments[itemId] = next;
        } else {
          delete assignments[itemId];
        }
        try {
          storage.set(ASSIGNMENTS_KEY, assignments);
        } catch {
          // Depolama hatası PluginManager tarafından üst uyarı bandına bildirilir.
        }
      };

      const deleteTagGlobally = (tag: string): void => {
        const catalog = getCatalog().filter((t) => t !== tag);
        const assignments: Record<string, string[]> = {};
        for (const [itemId, tags] of Object.entries(getAssignments())) {
          const next = tags.filter((t) => t !== tag);
          if (next.length > 0) {
            assignments[itemId] = next;
          }
        }
        try {
          storage.set(CATALOG_KEY, catalog);
          storage.set(ASSIGNMENTS_KEY, assignments);
          if (activeTaskFilter === tag) {
            activeTaskFilter = null;
          }
          if (activeNoteFilter === tag) {
            activeNoteFilter = null;
          }
        } catch {
          // Depolama hatası PluginManager tarafından üst uyarı bandına bildirilir.
        }
      };

      const actions: TagStoreActions = {
        getCatalog,
        getTagsForItem,
        assignTag,
        detachTag,
        deleteTagGlobally,
        getActiveFilter: (scope) => (scope === 'tasks' ? activeTaskFilter : activeNoteFilter),
        setActiveFilter: (scope, tag) => {
          if (scope === 'tasks') {
            activeTaskFilter = tag;
          } else {
            activeNoteFilter = tag;
          }
          context.notifyChange();
        },
      };

      const cleanupItemTags = (itemId: string) => {
        const assignments = getAssignments();
        if (itemId in assignments) {
          const next = { ...assignments };
          delete next[itemId];
          try {
            storage.set(ASSIGNMENTS_KEY, next);
          } catch {
            // Silme olayı temizliği başarısız olursa çekirdek etkilenmez.
          }
        }
      };

      events.on('task:deleted', ({ itemId }) => cleanupItemTags(itemId));
      events.on('note:deleted', ({ itemId }) => cleanupItemTags(itemId));

      context.registerTaskFilter('by-tag', (task) => {
        if (!activeTaskFilter) return true;
        return getTagsForItem(task.id).includes(activeTaskFilter);
      });

      context.registerNoteFilter('by-tag', (note) => {
        if (!activeNoteFilter) return true;
        return getTagsForItem(note.id).includes(activeNoteFilter);
      });

      context.registerSearchText('item-tags', (item) => {
        const tags = getTagsForItem(item.id);
        return tags.map((tag) => `#${tag} ${tag}`).join(' ');
      });

      const renderInlineTags = (itemId: string | undefined) => {
        if (!itemId) return null;
        const tags = getTagsForItem(itemId);
        if (tags.length === 0) return null;
        return (
          <span className={styles.metaGroup}>
            {tags.map((tag) => (
              <span key={tag} className={styles.underlinedTag}>
                #{tag}
              </span>
            ))}
          </span>
        );
      };

      context.registerSlot('task.meta', (ctx: SlotRenderContext) =>
        renderInlineTags(ctx.task?.id),
      );

      context.registerSlot('note.meta', (ctx: SlotRenderContext) =>
        renderInlineTags(ctx.note?.id),
      );

      context.registerSlot('list.toolbar', (ctx: SlotRenderContext) => {
        if (ctx.view !== 'tasks' && ctx.view !== 'notes') return null;
        const catalog = getCatalog();
        if (catalog.length === 0) return null;
        const scope = ctx.view;
        const activeFilter = actions.getActiveFilter(scope);

        return (
          <div className={styles.toolbar} role="group" aria-label="Etikete göre filtrele">
            <span className={styles.toolbarLabel}>Etiket:</span>
            <button
              type="button"
              className={`${styles.filterBtn} ${activeFilter === null ? styles.filterBtnActive : ''}`}
              aria-pressed={activeFilter === null}
              onClick={() => actions.setActiveFilter(scope, null)}
            >
              Tümü
            </button>
            {catalog.map((tag) => {
              const isActive = activeFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  className={`${styles.filterBtn} ${isActive ? styles.filterBtnActive : ''}`}
                  aria-pressed={isActive}
                  onClick={() => actions.setActiveFilter(scope, isActive ? null : tag)}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        );
      });

      context.registerSlot('editor.fields', (ctx: SlotRenderContext) => {
        const item = ctx.task ?? ctx.note ?? ctx.targetItem;
        if (!item) return null;
        const itemKindLabel = item.kind === 'task' ? 'görev' : 'not';
        return (
          <TagEditorFields
            key={item.id}
            itemId={item.id}
            itemKindLabel={itemKindLabel}
            actions={actions}
          />
        );
      });
    },

    deactivate() {
      activeTaskFilter = null;
      activeNoteFilter = null;
    },

    renderPreview() {
      return (
        <span className={styles.previewTags}>
          <span className={styles.underlinedTag}>#okul</span>
          <span className={styles.underlinedTag}>#rapor</span>
        </span>
      );
    },
  };
}

export const tagPlugin = createTagPlugin();
