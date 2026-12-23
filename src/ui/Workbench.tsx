import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import {
  CoreValidationError,
  WorkspaceStore,
  formatFullTodayTr,
  formatShortDateTr,
  type TaskStatusFilter,
} from '../core';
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
}

const PLANNED_PLUGIN_STRIPS = [
  {
    id: 'tag-plugin',
    name: 'Etiketleme Eklentisi',
    desc: 'Not ve görevlere çoklu etiket ekler, etiket oluşturur ve filtreleme sağlar.',
    meta: 'Hedef yuvalar: task.meta, note.meta, editor.fields, list.toolbar · Aşama 4',
  },
  {
    id: 'priority-deadline-plugin',
    name: 'Öncelik ve Son Tarih Eklentisi',
    desc: 'Görevlere düşük/orta/yüksek öncelik ve son tarih atar; yaklaşan tarihleri ayırt eder.',
    meta: 'Hedef yuvalar: task.margin, task.meta, editor.fields, list.toolbar, today.aside · Aşama 4',
  },
] as const;

export function Workbench({ store }: WorkbenchProps) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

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

  const activeError = uiError ?? snapshot.lastError?.message ?? null;

  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const allTasks = store.getTasks();
  const activeTasks = store.getTasks({ status: 'active', query: searchQuery });
  const filteredTasks = store.getTasks({ status: statusFilter, query: searchQuery });
  const allNotes = store.getNotes();
  const filteredNotes = store.getNotes({ query: searchQuery });

  const selectedTask =
    selectedTaskId ? filteredTasks.find((t) => t.id === selectedTaskId) ?? allTasks.find((t) => t.id === selectedTaskId) ?? null : null;
  const effectiveSelectedNote =
    selectedNoteId
      ? filteredNotes.find((n) => n.id === selectedNoteId) ?? allNotes.find((n) => n.id === selectedNoteId) ?? null
      : filteredNotes[0] ?? null;

  function dismissError() {
    setUiError(null);
    store.clearError();
  }

  function showNotice(text: string) {
    setNotice(text);
  }

  function handleNavigate(nextView: NavView) {
    setView(nextView);
    setSidebarOpen(false);
    setMobileDetailOpen(false);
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

  function handleTaskTitleChange(id: string, title: string) {
    try {
      store.updateTask(id, { title });
      setUiError(null);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Görev başlığı güncellenemedi.');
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

  function handleNoteTitleChange(id: string, title: string) {
    try {
      store.updateNote(id, { title });
      setUiError(null);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Not başlığı boş bırakılamaz.');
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
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Görev ve notlarda ara..."
            aria-label="Görev ve notlarda ara"
            className={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.searchClear}
              aria-label="Aramayı temizle"
              onClick={() => setSearchQuery('')}
            >
              <CloseIcon />
            </button>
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
            <span className={styles.navCount}>0</span>
          </button>
        </nav>

        <div className={styles.sidebarFoot}>
          <div>Çekirdek v0.2.0</div>
          <div>Sözleşme API v1.0.0</div>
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
                    <span className={styles.sectionCount}>{activeTasks.length}</span>
                  </div>

                  {activeTasks.length === 0 ? (
                    <p className={styles.emptyLine}>
                      {searchQuery
                        ? 'Aramayla eşleşen açık görev bulunamadı.'
                        : 'Bugün için bekleyen görev kalmadı.'}
                    </p>
                  ) : (
                    <ul className={styles.ruledList}>
                      {activeTasks.map((task) => (
                        <li key={task.id} className={styles.taskRow}>
                          <SlotFrame name="task.margin" showSlots={showSlots} inline />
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
                          <SlotFrame name="task.meta" showSlots={showSlots} inline />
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
                    <span className={styles.sectionCount}>{filteredNotes.length}</span>
                  </div>

                  {filteredNotes.length === 0 ? (
                    <p className={styles.emptyLine}>
                      {searchQuery
                        ? 'Aramayla eşleşen not bulunamadı.'
                        : 'Henüz not eklenmedi. Yeni not düğmesiyle başlayın.'}
                    </p>
                  ) : (
                    <div>
                      {filteredNotes.slice(0, 4).map((note) => (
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
                          <SlotFrame name="note.meta" showSlots={showSlots} inline />
                        </button>
                      ))}
                    </div>
                  )}

                  <SlotFrame name="today.aside" showSlots={showSlots} />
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

              <SlotFrame name="list.toolbar" showSlots={showSlots} />

              {filteredTasks.length === 0 ? (
                <p className={styles.emptyLine}>
                  {searchQuery
                    ? 'Aramayla eşleşen görev bulunamadı.'
                    : 'Henüz görev yok. Yukarıya yazıp Enter\'a bas.'}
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
                        <SlotFrame name="task.margin" showSlots={showSlots} inline />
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
                        <SlotFrame name="task.meta" showSlots={showSlots} inline />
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
                  <input
                    id="task-detail-title"
                    key={selectedTask.id}
                    type="text"
                    defaultValue={selectedTask.title}
                    onBlur={(event) => handleTaskTitleChange(selectedTask.id, event.target.value)}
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

                  <SlotFrame name="editor.fields" showSlots={showSlots} />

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

              {filteredNotes.length === 0 ? (
                <p className={styles.emptyLine}>
                  {searchQuery ? 'Aramayla eşleşen not bulunamadı.' : 'Henüz not oluşturulmadı.'}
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
                        <SlotFrame name="note.meta" showSlots={showSlots} inline />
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
                  <input
                    key={effectiveSelectedNote.id}
                    type="text"
                    aria-label="Not başlığı"
                    defaultValue={effectiveSelectedNote.title}
                    onBlur={(event) =>
                      handleNoteTitleChange(effectiveSelectedNote.id, event.target.value)
                    }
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

                  <SlotFrame name="editor.fields" showSlots={showSlots} />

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
                  <p className={styles.dateLine}>Sözleşme: PluginContract v1.0.0</p>
                  <h1 className={styles.pageTitle}>Eklentiler</h1>
                </div>
              </header>

              <p className={styles.emptyLine}>
                Çekirdek sistem şu an tek renkli mürekkeple çalışıyor. Aşama 3 ve Aşama 4 içinde{' '}
                <strong>PluginRegistry</strong>, <strong>PluginManager</strong> ve aşağıdaki iki
                yerleşik eklenti bu ekrana bağlanacaktır. Alt çubuktaki{' '}
                <strong>Yuvaları göster</strong> anahtarıyla genişletme noktalarını şimdiden
                inceleyebilirsiniz.
              </p>

              <div>
                {PLANNED_PLUGIN_STRIPS.map((strip) => (
                  <article key={strip.id} className={styles.pluginStrip}>
                    <span className={styles.stripInkBlock} aria-hidden="true" />
                    <div>
                      <h2 className={styles.stripTitle}>{strip.name}</h2>
                      <p className={styles.stripDesc}>{strip.desc}</p>
                      <p className={styles.stripMeta}>{strip.meta}</p>
                    </div>
                    <span className={styles.stripState}>Sıradaki aşama</span>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className={styles.layerBar} aria-label="Katman çubuğu">
        <div className={styles.layerList}>
          <span className={styles.coreLayerChip}>
            <span className={styles.inkSwatch} aria-hidden="true" />
            <span>Çekirdek katmanı (etkin eklenti: 0)</span>
          </span>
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
