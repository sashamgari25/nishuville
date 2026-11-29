import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase.js';
import { auth } from '../services/firebaseAuth.js';
import { backfillPublicIndexes } from '../services/contentMaintenance.js';
import { useAdminContentPage } from '../hooks/useAdminContentPage.js';
import AlbumEditor from '../components/AlbumEditor.jsx';
import NewAlbumForm from '../components/NewAlbumForm.jsx';
import ProjectEditor from '../components/ProjectEditor.jsx';
import './ManagePage.css';

const ADMIN_UID = import.meta.env.VITE_FIREBASE_ADMIN_UID;

function Pager({ page }) {
  return <nav className="studio-pager" aria-label="Content pages">
    <button className="studio-button studio-button-ghost" disabled={page.loading || page.page === 1} onClick={page.previousPage}>← Previous</button>
    <span>Page <strong>{page.page}</strong> · 12 per page</span>
    <button className="studio-button studio-button-ghost" disabled={page.loading || !page.hasNextPage} onClick={page.nextPage}>Next →</button>
  </nav>;
}

export default function ManagePage() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('albums');
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [maintenance, setMaintenance] = useState('');
  const [maintaining, setMaintaining] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [featuredCount, setFeaturedCount] = useState(0);

  const isAdmin = Boolean(ADMIN_UID && user?.uid === ADMIN_UID);
  const albumPage = useAdminContentPage('albums', isAdmin && activeTab === 'albums');
  const projectPage = useAdminContentPage('projects', isAdmin && activeTab === 'projects');
  const page = activeTab === 'albums' ? albumPage : projectPage;
  const inEditor = creatingAlbum || editingAlbum || creatingProject || editingProject;

  useEffect(() => onAuthStateChanged(auth, (current) => {
    setUser(current); setAuthLoading(false);
  }, (err) => { setAuthError(err.message); setAuthLoading(false); }), []);

  useEffect(() => {
    if (!isAdmin) return undefined;
    return onSnapshot(query(collection(db, 'projects'), where('featured', '==', true), limit(3)),
      (snapshot) => setFeaturedCount(snapshot.size),
      (err) => console.warn('Unable to count featured projects:', err.message));
  }, [isAdmin]);

  async function changeAuth(action) {
    setAuthBusy(true);
    setAuthError('');
    try {
      if (action === 'in') await signInWithPopup(auth, new GoogleAuthProvider());
      else {
        await signOut(auth);
        closeEditors(false);
      }
    } catch (err) { setAuthError(err.message); }
    finally { setAuthBusy(false); }
  }

  function closeEditors(refresh = true) {
    setCreatingAlbum(false); setEditingAlbum(null);
    setCreatingProject(false); setEditingProject(null);
    if (refresh) { albumPage.refresh(); projectPage.refresh(); }
  }

  function switchTab(tab) {
    closeEditors(false);
    setActiveTab(tab);
    setActionError('');
  }

  async function removeItem(item) {
    const type = activeTab === 'albums' ? 'album' : 'project';
    const typed = window.prompt(`Permanently delete ${type} “${item.title}”?\n\nType the exact title to confirm:`);
    if (typed !== item.title) return;
    setDeletingId(item.id); setActionError('');
    try {
      await deleteDoc(doc(db, activeTab, item.id));
      page.refresh();
    } catch (err) { setActionError(err.message || 'Unable to delete item.'); }
    finally { setDeletingId(null); }
  }

  async function runMaintenance() {
    if (!isAdmin || maintaining) return;
    setMaintaining(true); setMaintenance('');
    try {
      const result = await backfillPublicIndexes();
      setMaintenance(`Indexed ${result.albums} albums and ${result.projects} projects; ${result.genres} genres registered.`);
      albumPage.refresh(); projectPage.refresh();
    } catch (err) { setMaintenance(`Migration error: ${err.message}`); }
    finally { setMaintaining(false); }
  }

  async function exportBackup() {
    if (!isAdmin || exporting) return;
    setExporting(true); setMaintenance('');
    try {
      const [albumSnapshot, projectSnapshot] = await Promise.all([
        getDocs(collection(db, 'albums')), getDocs(collection(db, 'projects'))
      ]);
      const backup = {
        format: 'nishuville-firestore-backup-v1',
        exportedAt: new Date().toISOString(),
        albums: albumSnapshot.docs.map((snapshot) => ({ ...snapshot.data(), id: snapshot.id })),
        projects: projectSnapshot.docs.map((snapshot) => ({ ...snapshot.data(), id: snapshot.id }))
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type:'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `nishuville-firestore-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMaintenance(`Backup exported: ${backup.albums.length} albums, ${backup.projects.length} projects.`);
    } catch (err) { setMaintenance(`Backup error: ${err.message}`); }
    finally { setExporting(false); }
  }

  return <main className="studio" id="studio-top">
    <div className="studio-shell">
      <header className="studio-topbar">
        <a href="/" className="studio-brand" aria-label="Nishuville homepage"><span className="studio-brand-mark">N.</span><span>NISHUVILLE <small>CONTENT STUDIO</small></span></a>
        <a className="studio-back" href="/">↗ View site</a>
      </header>

      {authLoading ? <section className="studio-auth" role="status"><p>Checking your access…</p></section>
        : !user ? <section className="studio-auth">
          <span className="studio-kicker">PRIVATE WORKSPACE</span>
          <h1>Your creative archive, in one place.</h1>
          <p>Sign in to manage albums, ratings, artwork and projects.</p>
          <button className="studio-button studio-button-primary" disabled={authBusy} onClick={() => changeAuth('in')}>Continue with Google →</button>
          {authError && <p role="alert" className="studio-error">{authError}</p>}
        </section>
          : !isAdmin ? <section className="studio-auth">
            <span className="studio-kicker">RESTRICTED</span><h1>Access denied.</h1>
            <p>This account is not authorised to manage Nishuville.</p>
            <button className="studio-button studio-button-secondary" disabled={authBusy} onClick={() => changeAuth('out')}>Sign out</button>
            {authError && <p role="alert" className="studio-error">{authError}</p>}
          </section>
            : <>
              <section className="studio-hero">
                <div><span className="studio-kicker">YOUR CREATIVE CONTROL ROOM</span>
                  <h1>Content <em>Studio.</em></h1>
                  <p>Make something worth keeping. Everything you publish appears on the live site.</p>
                </div>
                <div className="studio-account"><span className="studio-online-dot"/> Signed in <strong>{user.email}</strong>
                  <button type="button" className="studio-signout" disabled={authBusy} onClick={() => changeAuth('out')}>Sign out ↗</button>
                </div>
              </section>

              <div className="studio-summary">
                <div className="studio-summary-item"><span>01 / MUSIC</span><strong>Albums</strong><small>Ratings, tracklists and reviews</small></div>
                <div className="studio-summary-item"><span>02 / PORTFOLIO</span><strong>Projects</strong><small>Images, links and tech stacks</small></div>
                <div className="studio-summary-item"><span>03 / ON THE HOME</span><strong>{featuredCount}<span className="studio-muted"> / 2</span></strong><small>Featured project slots</small></div>
              </div>

              <section className="studio-workspace">
                <div className="studio-workspace-top">
                  <div><span className="studio-kicker">MANAGE CONTENT</span><h2>Your library</h2></div>
                  <div className="studio-tabs" role="group" aria-label="Content type">
                    {['albums', 'projects'].map((tab) => <button key={tab} type="button" className={activeTab === tab ? 'studio-tab active' : 'studio-tab'} aria-pressed={activeTab === tab} onClick={() => switchTab(tab)}>{tab === 'albums' ? '◉ Albums' : '◇ Projects'}</button>)}
                  </div>
                </div>

                {inEditor ? <div className="studio-edit-area">
                  {creatingAlbum ? <NewAlbumForm onClose={() => closeEditors()} />
                    : editingAlbum ? <AlbumEditor key={editingAlbum.id} album={editingAlbum} onClose={() => closeEditors()} />
                      : <ProjectEditor key={editingProject?.id ?? 'new-project'} project={editingProject} onClose={() => closeEditors()} />}
                </div> : <>
                  <div className="studio-toolbar">
                    <label className="studio-search-label">
                      <span className="studio-search-icon" aria-hidden="true">⌕</span>
                      <span className="sr-only">Search {activeTab}</span>
                      <input type="search" value={page.search} onChange={(event) => page.updateSearch(event.target.value)} placeholder={activeTab === 'albums' ? 'Search an album or artist…' : 'Search projects, technology or tags…'} />
                    </label>
                    <button className="studio-button studio-button-primary" onClick={() => { setActionError(''); if (activeTab === 'albums') setCreatingAlbum(true); else setCreatingProject(true); }}>+ New {activeTab === 'albums' ? 'album' : 'project'}</button>
                  </div>
                  <div className="studio-list-header"><span>{activeTab === 'albums' ? 'ALBUM / ARTIST' : 'PROJECT / TECHNOLOGY'}</span><span>ACTIONS</span></div>
                  {actionError && <p role="alert" className="studio-error">{actionError}</p>}
                  {page.error && <div role="alert" className="studio-error"><strong>Could not load this page.</strong><p>{page.error}</p></div>}
                  {page.loading && <p className="studio-list-status" role="status">Loading your {activeTab}…</p>}
                  {!page.loading && !page.error && page.items.length === 0 && <div className="studio-empty"><span>✳</span><h3>Nothing here yet.</h3><p>{page.search ? 'Try a different search.' : `Create your first ${activeTab === 'albums' ? 'album' : 'project'} to get started.`}</p></div>}
                  {!page.loading && !page.error && <div className="studio-list">
                    {page.items.map((item) => <article className="studio-item" key={item.id}>
                      <div className="studio-item-main">
                        {(item.cover || item.image) ? <img className={activeTab === 'albums' ? 'studio-item-art square' : 'studio-item-art'} src={item.cover || item.image} alt="" loading="lazy" /> : <span className="studio-item-placeholder">{activeTab === 'albums' ? '♫' : '◇'}</span>}
                        <div className="studio-item-details"><strong>{item.title}</strong>
                          <span>{activeTab === 'albums' ? item.artist : (item.technologies ?? []).slice(0, 3).join(' · ') || 'No technologies yet'}</span>
                          {activeTab === 'projects' && item.featured && <small className="studio-featured">✦ Featured · #{item.number ?? '?'}</small>}
                        </div>
                      </div>
                      <div className="studio-item-actions">
                        <button className="studio-button studio-button-secondary" type="button" onClick={() => { setActionError(''); if (activeTab === 'albums') setEditingAlbum(item); else setEditingProject(item); }}>Edit ↗</button>
                        <button className="studio-button studio-button-danger" type="button" disabled={deletingId === item.id} onClick={() => removeItem(item)}>{deletingId === item.id ? 'Deleting…' : 'Delete'}</button>
                      </div>
                    </article>)}
                  </div>}
                  {!page.error && <Pager page={page} />}
                </>}
              </section>

              <details className="studio-maintenance">
                <summary>Database maintenance <span>↗</span></summary>
                <p>One-time setup and repair for Firestore search, rating order and genre indexes. Safe to rerun; it only updates generated metadata.</p>
                <div className="studio-maintenance-actions">
                  <button className="studio-button studio-button-secondary" type="button" onClick={exportBackup} disabled={exporting}>{exporting ? 'Exporting…' : '↓ Export Firestore backup'}</button>
                  <button className="studio-button studio-button-secondary" type="button" onClick={runMaintenance} disabled={maintaining}>{maintaining ? 'Rebuilding…' : 'Rebuild content indexes'}</button>
                </div>
                {maintenance && <p role="status">{maintenance}</p>}
              </details>
              {authError && <p role="alert" className="studio-error">{authError}</p>}
              <footer className="studio-footer">NISHUVILLE / CREATE WITH INTENTION <span>Private dashboard · Firebase</span></footer>
            </>}
    </div>
  </main>;
}
