import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
} from 'react';
import {
  CoreValidationError,
  WorkspaceStore,
  formatFullTodayTr,
  formatShortDateTr,
  matchesQueryTr,
  type TaskStatusFilter,
  type WorkspaceItem,
} from '../core';
import { PluginManager } from '../plugin-manager';
import { SlotFrame } from './SlotFrame';
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  LayeredNotebookMark,
  LayersIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './icons';
import styles from './Workbench.module.css';

type NavView = 'today' | 'tasks' | 'notes' | 'plugins';

interface WorkbenchProps {
  store: WorkspaceStore;
  pluginManager: PluginManager;
}

interface EditableTitleInputProps {
  id?: string;
  ariaLabel?: string;
  itemId: string;
  committedTitle: string;
  className: string;
  onCommit: (id: string, nextTitle: string) => boolean;
}

/**
 * Kontrollü başlık alanı: geçersiz/boş başlıkta hata uyarısı üretir ve son geçerli başlığa döner.
 * Enter ile kaydeder, Escape ile kaydedilmemiş değişikliği iptal eder.
 */
function EditableTitleInput({
  id,
  ariaLabel,
  itemId,
  committedTitle,
  className,
  onCommit,
}: EditableTitleInputProps) {
  const [draft, setDraft] = useState(committedTitle);
  const skipNextBlurRef = useRef(false);

  useEffect(() => {
    setDraft(committedTitle);
  }, [itemId, committedTitle]);

  function attemptCommit(): boolean {
    if (draft === committedTitle) {
      return true;
    }
    const ok = onCommit(itemId, draft);
    if (!ok) {
      setDraft(committedTitle);
      return false;
    }
    setDraft(draft.trim());
    return true;
  }

  return (
    <input
      id={id}
      type="text"
      aria-label={ariaLabel}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={() => {
        skipNextBlurRef.current = false;
      }}
      onBlur={() => {
        if (skipNextBlurRef.current) {
          skipNextBlurRef.current = false;
          return;
        }
        attemptCommit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          attemptCommit();
          skipNextBlurRef.current = true;
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          skipNextBlurRef.current = true;
          setDraft(committedTitle);
          event.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

export function Workbench({ store, pluginManager }: WorkbenchProps) {
  useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useSyncExternalStore(
    pluginManager.subscribe,
    pluginManager.getSnapshot,
    pluginManager.getSnapshot,
  );
  const storeSnapshot = store.getSnapshot();
  const pluginSnapshot = pluginManager.getSnapshot();

  const [view, setView] = useState<NavView>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSlots, setShowSlots] = useState(false);
  const [uiError, setUiError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const activeError =
    uiError ?? storeSnapshot.lastError?.message ?? pluginSnapshot.lastError ?? null;

  useEffect(() => {
    function onGlobalKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    }
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function matchesItemSearch(item: WorkspaceItem): boolean {
    if (!searchQuery.trim()) {
      return true;
    }
    const body = item.kind === 'task' ? item.notes : item.content;
    const pluginText = pluginManager.getSearchableText(item);
    return matchesQueryTr(`${item.title} ${body} ${pluginText}`, searchQuery);
  }

  const allTasks = store.getTasks();
  const allNotes = store.getNotes();
  // Bugün ekranı araç çubuğu filtrelerinden izoledir; yalnızca küresel arama uygulanır.
  const todayActiveTasks = store.getTasks({ status: 'active' }).filter(matchesItemSearch);
  const todayNotes = allNotes.filter(matchesItemSearch);
  // Görevler ve Notlar ekranlarında ilgili araç çubuğu eklenti filtreleri ve sıralayıcılar uygulanır.
  const filteredTasks = pluginManager.applyTaskTransforms(
    store.getTasks({ status: statusFilter }).filter(matchesItemSearch),
  );
  const filteredNotes = pluginManager.applyNoteTransforms(allNotes.filter(matchesItemSearch));

  const descriptors = pluginManager.getPluginDescriptors();
  const compatibleDescriptors = descriptors.filter((d) => d.status !== 'incompatible');
  const enabledPluginCount = pluginManager.getEnabledCount();

  const selectedTask = selectedTaskId
    ? filteredTasks.find((t) => t.id === selectedTaskId) ??
      allTasks.find((t) => t.id === selectedTaskId) ??
      null
    : null;
  const effectiveSelectedNote = selectedNoteId
    ? filteredNotes.find((n) => n.id === selectedNoteId) ??
      allNotes.find((n) => n.id === selectedNoteId) ??
      null
    : filteredNotes[0] ?? null;

  function dismissError() {
    setUiError(null);
    store.clearError();
    pluginManager.clearError();
  }

  const handlePluginRenderError = useCallback(
    (pluginId: string, message: string) => {
      pluginManager.recordRenderError(pluginId, message);
    },
    [pluginManager],
  );

  function showNotice(text: string) {
    setNotice(text);
  }

  function handleNavigate(nextView: NavView) {
    setView(nextView);
    setSidebarOpen(false);
    setMobileDetailOpen(false);
  }

  function handleTogglePlugin(pluginId: string, pluginName: string) {
    try {
      const enabled = pluginManager.togglePlugin(pluginId);
      setUiError(null);
      if (enabled) {
        showNotice(`${pluginName} etkinleştirildi.`);
      } else {
        showNotice(`${pluginName} kapalı. Kayıtlı verilerin silinmedi.`);
      }
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Eklenti durumu değiştirilemedi.');
    }
  }

  function handleCreateTask(event: FormEvent) {
    event.preventDefault();
    try {
      const created = store.createTask({ title: newTaskTitle });
      setNewTaskTitle('');
      setUiError(null);
      setSelectedTaskId(created.id);
      showNotice('Görev eklendi.');
    } catch (err) {
      setUiError(
        err instanceof CoreValidationError || err instanceof Error
          ? err.message
          : 'Görev eklenirken bir hata oluştu.',
      );
    }
  }

  function handleToggleTask(id: string) {
    try {
      const updated = store.toggleTask(id);
      setUiError(null);
      showNotice(updated.completed ? 'Görev tamamlandı.' : 'Görev yeniden açıldı.');
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Görev durumu değiştirilemedi.');
    }
  }

  function handleTaskTitleChange(id: string, title: string): boolean {
    try {
      store.updateTask(id, { title });
      setUiError(null);
      return true;
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Görev başlığı güncellenemedi.');
      return false;
    }
  }

  function handleTaskNotesChange(id: string, notes: string) {
    try {
      store.updateTask(id, { notes });
      setUiError(null);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Görev notları kaydedilemedi.');
    }
  }

  function handleDeleteTask(id: string) {
    try {
      store.deleteTask(id);
      setSelectedTaskId(null);
      setMobileDetailOpen(false);
      setUiError(null);
      showNotice('Görev silindi.');
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Görev silinemedi.');
    }
  }

  function handleCreateNote() {
    try {
      const created = store.createNote({ title: 'Adsız not', content: '' });
      setSelectedNoteId(created.id);
      setView('notes');
      setMobileDetailOpen(true);
      setUiError(null);
      showNotice('Yeni not oluşturuldu.');
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Not oluşturulamadı.');
    }
  }

  function handleNoteTitleChange(id: string, title: string): boolean {
    try {
      store.updateNote(id, { title });
      setUiError(null);
      return true;
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Not başlığı boş bırakılamaz.');
      return false;
    }
  }

  function handleNoteContentChange(id: string, content: string) {
    try {
      store.updateNote(id, { content });
      setUiError(null);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Not içeriği kaydedilemedi.');
    }
  }

  function handleDeleteNote(id: string) {
    try {
      store.deleteNote(id);
      setSelectedNoteId(null);
      setMobileDetailOpen(false);
      setUiError(null);
      showNotice('Not silindi.');
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Not silinemedi.');
    }
  }

  function openTaskInPane(id: string) {
    setSelectedTaskId(id);
    setView('tasks');
    setMobileDetailOpen(true);
  }

  function openNoteInPane(id: string) {
    setSelectedNoteId(id);
    setView('notes');
    setMobileDetailOpen(true);
  }

  const pendingCount = allTasks.filter((t) => !t.completed).length;

  return (
    <div className={styles.appShell}>
      {sidebarOpen && (
        <button
          type="button"
          className={styles.sidebarBackdrop}
          aria-label="Menüyü kapat"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}
        aria-label="Ana gezinme"
      >
        <div className={styles.brandRow}>
          <button
            type="button"
            className={styles.brandButton}
            onClick={() => handleNavigate('today')}
          >
            <LayeredNotebookMark />
            <span className={styles.brandName}>DefterCore</span>
          </button>
          <button
            type="button"
            className={styles.drawerCloseBtn}
            aria-label="Gezinme menüsünü kapat"
            onClick={() => setSidebarOpen(false)}
          >
            <CloseIcon />
          </button>
        </div>

        <div className={styles.searchWrap}>
          <SearchIcon className={styles.searchIcon} />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Görev ve not ara..."
            aria-label="Görev ve notlarda ara"
            title="Aramaya odaklan (/)"
            className={styles.searchInput}
          />
          {searchQuery ? (
            <button
              type="button"
              className={styles.searchClear}
              aria-label="Aramayı temizle"
              onClick={() => setSearchQuery('')}
            >
              <CloseIcon />
            </button>
          ) : (
            <kbd className={styles.searchKbdHint} aria-hidden="true">
              /
            </kbd>
          )}
        </div>

        <nav className={styles.navList}>
          <button
            type="button"
            className={`${styles.navItem} ${view === 'today' ? styles.navItemActive : ''}`}
            aria-current={view === 'today' ? 'page' : undefined}
            onClick={() => handleNavigate('today')}
          >
            <span>Bugün</span>
            <span className={styles.navCount}>{pendingCount}</span>
          </button>
          <button
            type="button"
            className={`${styles.navItem} ${view === 'tasks' ? styles.navItemActive : ''}`}
            aria-current={view === 'tasks' ? 'page' : undefined}
            onClick={() => handleNavigate('tasks')}
          >
            <span>Görevler</span>
            <span className={styles.navCount}>{allTasks.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.navItem} ${view === 'notes' ? styles.navItemActive : ''}`}
            aria-current={view === 'notes' ? 'page' : undefined}
            onClick={() => handleNavigate('notes')}
          >
            <span>Notlar</span>
            <span className={styles.navCount}>{allNotes.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.navItem} ${view === 'plugins' ? styles.navItemActive : ''}`}
            aria-current={view === 'plugins' ? 'page' : undefined}
            onClick={() => handleNavigate('plugins')}
          >
            <span>Eklentiler</span>
            <span className={styles.navCount}>{enabledPluginCount}</span>
          </button>
        </nav>

        <div className={styles.sidebarFoot}>
          <div>Çekirdek v0.2.0</div>
          <div>Sözleşme API v1.0.0</div>
          <div>Kısayol: / arama</div>
        </div>
      </aside>

      <main className={styles.mainArea}>
        <header className={styles.mobileHeader}>
          <button
            type="button"
            className={styles.mobileMenuBtn}
            aria-label="Menüyü aç"
            onClick={() => setSidebarOpen(true)}
          >
            <MenuIcon />
          </button>
          <span className={styles.mobileBrand}>
            <LayeredNotebookMark />
            <span>DefterCore</span>
          </span>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleCreateNote}
            aria-label="Yeni not oluştur"
          >
            <PlusIcon />
            <span>Not</span>
          </button>
        </header>

        {activeError && (
          <div className={styles.errorBanner} role="alert">
            <span className={styles.errorTextWrap}>
              <AlertIcon />
              <span>{activeError}</span>
            </span>
            <button type="button" className={styles.errorDismiss} onClick={dismissError}>
              Kapat
            </button>
          </div>
        )}

        {notice && !activeError && (
          <div className={styles.statusNotice} role="status">
            <span>{notice}</span>
            <button type="button" className={styles.textLinkBtn} onClick={() => setNotice(null)}>
              Kapat
            </button>
          </div>
        )}

        {view === 'today' && (
          <div className={styles.viewScroll}>
            <div className={styles.todayInner}>
              <header className={styles.pageHeader}>
                <div>
                  <p className={styles.dateLine}>{formatFullTodayTr()}</p>
                  <h1 className={styles.pageTitle}>Bugün</h1>
                </div>
                <button type="button" className={styles.secondaryBtn} onClick={handleCreateNote}>
                  <PlusIcon />
                  <span>Yeni not</span>
                </button>
              </header>

              <form className={styles.quickAddForm} onSubmit={handleCreateTask} noValidate>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(event) => setNewTaskTitle(event.target.value)}
                  placeholder="Yeni görev yaz, Enter'a bas"
                  aria-label="Yeni görev başlığı"
                  className={styles.quickAddInput}
                />
                <button type="submit" className={styles.primaryBtn}>
                  Ekle
                </button>
              </form>

              <div className={styles.todayColumns}>
                <section aria-labelledby="today-tasks-heading">
                  <div className={styles.sectionHeader}>
                    <h2 id="today-tasks-heading" className={styles.sectionTitle}>
                      Devam eden görevler
                    </h2>
                    <span className={styles.sectionCount}>{todayActiveTasks.length}</span>
                  </div>

                  {todayActiveTasks.length === 0 ? (
                    <p className={styles.emptyLine}>
                      {searchQuery
                        ? 'Aramayla eşleşen açık görev bulunamadı.'
                        : 'Bugün için bekleyen görev kalmadı.'}
                    </p>
                  ) : (
                    <ul className={styles.ruledList}>
                      {todayActiveTasks.map((task) => (
                        <li key={task.id} className={styles.taskRow}>
                          <SlotFrame
                            name="task.margin"
                            showSlots={showSlots}
                            inline
                            onRenderError={handlePluginRenderError}
                            result={pluginManager.renderSlot('task.margin', {
                              task,
                              targetItem: task,
                              view: 'today',
                              onSelectTask: openTaskInPane,
                            })}
                          />
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={task.completed}
                            aria-label={`${task.title} görevini tamamlandı olarak işaretle`}
                            className={`${styles.checkBox} ${task.completed ? styles.checkBoxChecked : ''}`}
                            onClick={() => handleToggleTask(task.id)}
                          >
                            {task.completed && <CheckIcon />}
                          </button>
                          <button
                            type="button"
                            className={styles.taskTitleBtn}
                            onClick={() => openTaskInPane(task.id)}
                          >
                            {task.title}
                          </button>
                          <SlotFrame
                            name="task.meta"
                            showSlots={showSlots}
                            inline
                            onRenderError={handlePluginRenderError}
                            result={pluginManager.renderSlot('task.meta', {
                              task,
                              targetItem: task,
                              view: 'today',
                              onSelectTask: openTaskInPane,
                            })}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section aria-labelledby="today-notes-heading">
                  <div className={styles.sectionHeader}>
                    <h2 id="today-notes-heading" className={styles.sectionTitle}>
                      Son düzenlenen notlar
                    </h2>
                    <span className={styles.sectionCount}>{todayNotes.length}</span>
                  </div>

                  {todayNotes.length === 0 ? (
                    <p className={styles.emptyLine}>
                      {searchQuery
                        ? 'Aramayla eşleşen not bulunamadı.'
                        : 'Henüz not eklenmedi. Yeni not düğmesiyle başlayın.'}
                    </p>
                  ) : (
                    <div>
                      {todayNotes.slice(0, 4).map((note) => (
                        <button
                          key={note.id}
                          type="button"
                          className={styles.notePreviewRow}
                          onClick={() => openNoteInPane(note.id)}
                        >
                          <span className={styles.notePreviewTitle}>{note.title}</span>
                          <span className={styles.notePreviewExcerpt}>
                            {note.content.replace(/\n+/g, ' ').slice(0, 96) || 'Boş not'}
                          </span>
                          <span className={styles.notePreviewDate}>
                            {formatShortDateTr(note.updatedAt)}
                          </span>
                          <SlotFrame
                            name="note.meta"
                            showSlots={showSlots}
                            inline
                            onRenderError={handlePluginRenderError}
                            result={pluginManager.renderSlot('note.meta', {
                              note,
                              targetItem: note,
                              view: 'today',
                              onSelectNote: openNoteInPane,
                            })}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <SlotFrame
                    name="today.aside"
                    showSlots={showSlots}
                    onRenderError={handlePluginRenderError}
                    result={pluginManager.renderSlot('today.aside', {
                      view: 'today',
                      onSelectTask: openTaskInPane,
                      onSelectNote: openNoteInPane,
                    })}
                  />
                </section>
              </div>
            </div>
          </div>
        )}

        {view === 'tasks' && (
          <div className={styles.splitPane}>
            <section className={styles.listPane} aria-label="Görev listesi">
              <header className={styles.pageHeader}>
                <h1 className={styles.pageTitle}>Görevler</h1>
                <span className={styles.sectionCount}>{filteredTasks.length} kayıt</span>
              </header>

              <form className={styles.quickAddForm} onSubmit={handleCreateTask} noValidate>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(event) => setNewTaskTitle(event.target.value)}
                  placeholder="Yeni görev yaz, Enter'a bas"
                  aria-label="Yeni görev başlığı"
                  className={styles.quickAddInput}
                />
                <button type="submit" className={styles.primaryBtn}>
                  Ekle
                </button>
              </form>

              <div className={styles.filterRow} role="group" aria-label="Görev durumu filtresi">
                {(
                  [
                    ['all', 'Tümü'],
                    ['active', 'Devam eden'],
                    ['completed', 'Tamamlanan'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`${styles.filterBtn} ${statusFilter === value ? styles.filterBtnActive : ''}`}
                    onClick={() => setStatusFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <SlotFrame
                name="list.toolbar"
                showSlots={showSlots}
                onRenderError={handlePluginRenderError}
                result={pluginManager.renderSlot('list.toolbar', {
                  view: 'tasks',
                  onSelectTask: openTaskInPane,
                })}
              />

              {filteredTasks.length === 0 ? (
                <p className={styles.emptyLine}>
                  {allTasks.length === 0
                    ? "Henüz görev yok. Yukarıya yazıp Enter'a bas."
                    : 'Seçili filtre veya aramayla eşleşen görev bulunamadı.'}
                </p>
              ) : (
                <ul className={styles.ruledList}>
                  {filteredTasks.map((task) => {
                    const isSelected = selectedTask?.id === task.id;
                    return (
                      <li
                        key={task.id}
                        className={`${styles.taskRow} ${isSelected ? styles.taskRowSelected : ''}`}
                      >
                        <SlotFrame
                          name="task.margin"
                          showSlots={showSlots}
                          inline
                          onRenderError={handlePluginRenderError}
                          result={pluginManager.renderSlot('task.margin', {
                            task,
                            targetItem: task,
                            view: 'tasks',
                            onSelectTask: openTaskInPane,
                          })}
                        />
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={`${task.title} görevini tamamlandı olarak işaretle`}
                          className={`${styles.checkBox} ${task.completed ? styles.checkBoxChecked : ''}`}
                          onClick={() => handleToggleTask(task.id)}
                        >
                          {task.completed && <CheckIcon />}
                        </button>
                        <button
                          type="button"
                          className={`${styles.taskTitleBtn} ${task.completed ? styles.taskTitleDone : ''}`}
                          onClick={() => {
                            setSelectedTaskId(task.id);
                            setMobileDetailOpen(true);
                          }}
                        >
                          {task.title}
                        </button>
                        <SlotFrame
                          name="task.meta"
                          showSlots={showSlots}
                          inline
                          onRenderError={handlePluginRenderError}
                          result={pluginManager.renderSlot('task.meta', {
                            task,
                            targetItem: task,
                            view: 'tasks',
                            onSelectTask: openTaskInPane,
                          })}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section
              className={`${styles.detailPane} ${mobileDetailOpen && selectedTask ? styles.mobileDetailOpen : ''}`}
              aria-label="Görev ayrıntıları"
            >
              <button
                type="button"
                className={`${styles.secondaryBtn} ${styles.mobileBackBtn}`}
                onClick={() => setMobileDetailOpen(false)}
              >
                ← Görev listesine dön
              </button>

              {selectedTask ? (
                <>
                  <div className={styles.detailTopRow}>
                    <span className={styles.detailKindLabel}>Görev ayrıntısı</span>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => handleToggleTask(selectedTask.id)}
                    >
                      {selectedTask.completed ? 'Tamamlandı' : 'Devam ediyor'}
                    </button>
                  </div>

                  <label htmlFor="task-detail-title" className={styles.fieldLabel}>
                    Başlık
                  </label>
                  <EditableTitleInput
                    id="task-detail-title"
                    itemId={selectedTask.id}
                    committedTitle={selectedTask.title}
                    onCommit={handleTaskTitleChange}
                    className={styles.detailTitleInput}
                  />

                  <label htmlFor="task-detail-notes" className={styles.fieldLabel}>
                    Görev notları
                  </label>
                  <textarea
                    id="task-detail-notes"
                    value={selectedTask.notes}
                    onChange={(event) => handleTaskNotesChange(selectedTask.id, event.target.value)}
                    placeholder="Görev ayrıntıları veya alt notlar..."
                    className={styles.detailNotesArea}
                  />

                  <SlotFrame
                    name="editor.fields"
                    showSlots={showSlots}
                    onRenderError={handlePluginRenderError}
                    result={pluginManager.renderSlot('editor.fields', {
                      task: selectedTask,
                      targetItem: selectedTask,
                      view: 'tasks',
                    })}
                  />

                  <div className={styles.detailMetaBlock}>
                    <span>Oluşturulma: {formatShortDateTr(selectedTask.createdAt)}</span>
                    <span>Son güncelleme: {formatShortDateTr(selectedTask.updatedAt)}</span>
                  </div>

                  <div className={styles.detailActions}>
                    <span />
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      onClick={() => handleDeleteTask(selectedTask.id)}
                    >
                      <TrashIcon />
                      <span>Görevi sil</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className={styles.detailPlaceholder}>
                  Düzenlemek veya ayrıntılarını görmek için soldaki listeden bir görev seçin.
                </p>
              )}
            </section>
          </div>
        )}

        {view === 'notes' && (
          <div className={styles.notesSplit}>
            <section className={styles.notesIndex} aria-label="Not dizini">
              <div className={styles.notesIndexTop}>
                <h1 className={styles.sectionTitle}>Notlar</h1>
                <button type="button" className={styles.secondaryBtn} onClick={handleCreateNote}>
                  <PlusIcon />
                  <span>Yeni not</span>
                </button>
              </div>

              <div className={styles.notesToolbarWrap}>
                <SlotFrame
                  name="list.toolbar"
                  showSlots={showSlots}
                  onRenderError={handlePluginRenderError}
                  result={pluginManager.renderSlot('list.toolbar', {
                    view: 'notes',
                    onSelectNote: openNoteInPane,
                  })}
                />
              </div>

              {filteredNotes.length === 0 ? (
                <p className={styles.emptyLine}>
                  {allNotes.length === 0
                    ? 'Henüz not oluşturulmadı.'
                    : 'Seçili filtre veya aramayla eşleşen not bulunamadı.'}
                </p>
              ) : (
                <div>
                  {filteredNotes.map((note) => {
                    const isSelected = effectiveSelectedNote?.id === note.id;
                    return (
                      <button
                        key={note.id}
                        type="button"
                        className={`${styles.notePreviewRow} ${isSelected ? styles.notePreviewRowSelected : ''}`}
                        onClick={() => {
                          setSelectedNoteId(note.id);
                          setMobileDetailOpen(true);
                        }}
                      >
                        <span className={styles.notePreviewTitle}>{note.title}</span>
                        <span className={styles.notePreviewExcerpt}>
                          {note.content.replace(/\n+/g, ' ').slice(0, 80) || 'Boş not'}
                        </span>
                        <span className={styles.notePreviewDate}>
                          {formatShortDateTr(note.updatedAt)}
                        </span>
                        <SlotFrame
                          name="note.meta"
                          showSlots={showSlots}
                          inline
                          onRenderError={handlePluginRenderError}
                          result={pluginManager.renderSlot('note.meta', {
                            note,
                            targetItem: note,
                            view: 'notes',
                            onSelectNote: openNoteInPane,
                          })}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              className={`${styles.noteEditor} ${mobileDetailOpen && effectiveSelectedNote ? styles.mobileDetailOpen : ''}`}
              aria-label="Not düzenleyici"
            >
              <button
                type="button"
                className={`${styles.secondaryBtn} ${styles.mobileBackBtn}`}
                onClick={() => setMobileDetailOpen(false)}
              >
                ← Not dizinine dön
              </button>

              {effectiveSelectedNote ? (
                <div className={styles.noteEditorInner}>
                  <EditableTitleInput
                    ariaLabel="Not başlığı"
                    itemId={effectiveSelectedNote.id}
                    committedTitle={effectiveSelectedNote.title}
                    onCommit={handleNoteTitleChange}
                    className={styles.noteTitleInput}
                  />

                  <textarea
                    aria-label="Not metni"
                    value={effectiveSelectedNote.content}
                    onChange={(event) =>
                      handleNoteContentChange(effectiveSelectedNote.id, event.target.value)
                    }
                    placeholder="Notunuzu buraya yazın..."
                    className={styles.noteBodyArea}
                  />

                  <SlotFrame
                    name="editor.fields"
                    showSlots={showSlots}
                    onRenderError={handlePluginRenderError}
                    result={pluginManager.renderSlot('editor.fields', {
                      note: effectiveSelectedNote,
                      targetItem: effectiveSelectedNote,
                      view: 'notes',
                    })}
                  />

                  <footer className={styles.noteFooter}>
                    <span>
                      {effectiveSelectedNote.content.length} karakter · Son kayıt:{' '}
                      {formatShortDateTr(effectiveSelectedNote.updatedAt)}
                    </span>
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      onClick={() => handleDeleteNote(effectiveSelectedNote.id)}
                    >
                      <TrashIcon />
                      <span>Notu sil</span>
                    </button>
                  </footer>
                </div>
              ) : (
                <p className={styles.detailPlaceholder}>
                  Okumak veya düzenlemek için bir not seçin ya da yeni not oluşturun.
                </p>
              )}
            </section>
          </div>
        )}

        {view === 'plugins' && (
          <div className={styles.viewScroll}>
            <div className={styles.todayInner}>
              <header className={styles.pageHeader}>
                <div>
                  <p className={styles.dateLine}>
                    Sözleşme: PluginContract v1.0.0 · {enabledPluginCount} etkin /{' '}
                    {compatibleDescriptors.length} uyumlu
                  </p>
                  <h1 className={styles.pageTitle}>Eklentiler</h1>
                </div>
              </header>

              {descriptors.length === 0 ? (
                <p className={styles.emptyLine}>Sisteme kayıtlı eklenti bulunmuyor.</p>
              ) : (
                <div>
                  {descriptors.map((desc) => {
                    const isEnabled = desc.status === 'enabled';
                    const isBroken = desc.status === 'incompatible' || desc.status === 'error';
                    const barColor = isEnabled
                      ? desc.manifest.ink
                      : isBroken
                        ? 'var(--ink-error)'
                        : 'var(--rule-strong)';

                    return (
                      <article key={desc.id} className={styles.pluginStrip}>
                        <span
                          className={styles.stripInkBlock}
                          style={{ backgroundColor: barColor }}
                          aria-hidden="true"
                        />
                        <div>
                          <h2 className={styles.stripTitle}>{desc.manifest.name}</h2>
                          <p className={styles.stripDesc}>{desc.manifest.description}</p>
                          <p className={styles.stripMeta}>
                            {desc.manifest.id} · sürüm {desc.manifest.version} · API{' '}
                            {desc.manifest.apiVersion} · yuvalar: {desc.manifest.slots.join(', ')}
                          </p>

                          {(isBroken || Boolean(desc.errorMessage)) && desc.errorMessage && (
                            <div className={styles.stripErrorBox} role="alert">
                              <AlertIcon />
                              <span>{desc.errorMessage}</span>
                            </div>
                          )}

                          {!isBroken && (desc.renderPreview || desc.renderMarginPreview) && (
                            <div className={styles.stripPreview}>
                              <span className={styles.stripPreviewLabel}>Örnek satır:</span>
                              {isEnabled && desc.renderMarginPreview && (
                                <span
                                  style={
                                    {
                                      '--plugin-ink': desc.manifest.ink,
                                      color: desc.manifest.ink,
                                    } as CSSProperties
                                  }
                                >
                                  {desc.renderMarginPreview(desc.manifest.ink)}
                                </span>
                              )}
                              <span className={styles.stripPreviewTitle}>
                                ☐ Yazılım Mühendisliği raporunu teslim et
                              </span>
                              {isEnabled ? (
                                desc.renderPreview && (
                                  <span
                                    style={
                                      {
                                        '--plugin-ink': desc.manifest.ink,
                                        color: desc.manifest.ink,
                                      } as CSSProperties
                                    }
                                  >
                                    {desc.renderPreview(desc.manifest.ink)}
                                  </span>
                                )
                              ) : (
                                <span className={styles.stripPreviewMuted}>
                                  Eklenti kapalı — katman gizlendi, kayıtlı veriler korunuyor.
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {isBroken ? (
                          <span className={styles.stripStateError}>
                            <AlertIcon />
                            <span>Yüklenemedi</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            aria-label={`${desc.manifest.name} eklentisini ${isEnabled ? 'kapat' : 'aç'}`}
                            className={`${styles.stripSwitchBtn} ${isEnabled ? styles.stripSwitchOn : ''}`}
                            style={
                              isEnabled ? { backgroundColor: desc.manifest.ink } : undefined
                            }
                            onClick={() => handleTogglePlugin(desc.id, desc.manifest.name)}
                          >
                            {isEnabled ? 'Açık' : 'Kapalı'}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className={styles.layerBar} aria-label="Katman çubuğu">
        <div className={styles.layerList}>
          {compatibleDescriptors.length === 0 ? (
            <span className={styles.coreLayerChip}>
              <span className={styles.inkSwatch} aria-hidden="true" />
              <span>Çekirdek katmanı (etkin eklenti: 0)</span>
            </span>
          ) : (
            <>
              <span className={styles.coreLayerChip}>
                <span className={styles.inkSwatch} aria-hidden="true" />
                <span>Çekirdek</span>
              </span>
              {compatibleDescriptors.map((desc) => {
                const isEnabled = desc.status === 'enabled';
                return (
                  <button
                    key={desc.id}
                    type="button"
                    aria-pressed={isEnabled}
                    className={`${styles.layerToggleBtn} ${isEnabled ? styles.layerToggleOn : ''}`}
                    onClick={() => handleTogglePlugin(desc.id, desc.manifest.name)}
                  >
                    <span
                      className={styles.layerSwatch}
                      style={
                        isEnabled
                          ? {
                              backgroundColor: desc.manifest.ink,
                              borderColor: desc.manifest.ink,
                            }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    <span>
                      {desc.manifest.name}: {isEnabled ? 'açık' : 'kapalı'}
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>
        <button
          type="button"
          aria-pressed={showSlots}
          className={`${styles.xrayBtn} ${showSlots ? styles.xrayBtnActive : ''}`}
          onClick={() => setShowSlots((prev) => !prev)}
        >
          <LayersIcon />
          <span>{showSlots ? 'Yuvaları gizle' : 'Yuvaları göster'}</span>
        </button>
      </footer>
    </div>
  );
}
