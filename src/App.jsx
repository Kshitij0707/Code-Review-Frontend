import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pulse as Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BracketsCurly, Check, CheckCircle,
  CaretDown as ChevronDown, CaretLeft as ChevronLeft, CaretRight as ChevronRight, WarningCircle as CircleAlert, Clock, Code, Command, Download, File,
  FileArchive, FileCode, FileText, Funnel as Filter, GithubLogo, GitBranch, SquaresFour as LayoutDashboard, SignOut as LogOut,
  MagnifyingGlass, List as Menu, Plus, MagnifyingGlass as Search, Gear as Settings, ShieldCheck, Trash, UploadSimple,
  UserCircle, X, Warning, XCircle, SlidersHorizontal, Copy, Eye, LockKey, ChartLineUp
} from '@phosphor-icons/react';
import { api, getToken, setToken } from './api';
import { AuthScreen, Overview, HistoryPage, ReviewPage, SubmitModal, ProfileModal } from './components/WorkspaceComponents';
import ResetPasswordPage from './features/auth/ResetPasswordPage';
import { Route, Routes } from 'react-router-dom';

const cx = (...a) => a.filter(Boolean).join(' ');
const fmtDate = (v) => v ? new Date(v).toLocaleString([], { dateStyle:'medium', timeStyle:'short' }) : 'Not available';
const shortDate = (v) => v ? new Date(v).toLocaleDateString([], { month:'short', day:'numeric' }) : '—';
const statusClass = (s='') => `status status-${s.toLowerCase()}`;
const severityClass = (s='') => `severity severity-${s.toLowerCase()}`;
const initials = (name='User') => name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();

function WorkspaceApp() {
  const [token, setTokenState] = useState(getToken());
  const [profile, setProfile] = useState(null);
  const [page, setPage] = useState('overview');
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState({ content:[], totalElements:0, totalPages:0, pageNumber:0 });
  const [dashboardHistory, setDashboardHistory] = useState({ content:[], totalElements:0, totalPages:0, pageNumber:0, statusCounts:{} });
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [historyPage, setHistoryPage] = useState(0);
  const [showSubmit, setShowSubmit] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authBusy, setAuthBusy] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNav, setMobileNav] = useState(false);

  const notify = (message) => { setToast(message); window.setTimeout(()=>setToast(''), 3200); };
  const loadProfile = useCallback(async () => { const p = await api.profile(); setProfile(p); }, []);
  const loadHistory = useCallback(async (pageNo=0, title=search, status=statusFilter) => {
    const result = await api.history({ page:pageNo, size:8, sort:'createdAt', direction:'DESC', title, status });
    setHistory(result); setHistoryPage(pageNo);
  }, [search,statusFilter]);
  const loadDashboardHistory = useCallback(async () => {
    const params = { size:100, sort:'createdAt', direction:'DESC' };
    const firstPage = await api.history({ ...params, page:0 });
    const reviews = [...(firstPage.content || [])];
    for (let pageNo=1; pageNo<(firstPage.totalPages || 0); pageNo++) {
      const result = await api.history({ ...params, page:pageNo });
      reviews.push(...(result.content || []));
    }
    const statusCounts = reviews.reduce((counts, review) => {
      counts[review.status] = (counts[review.status] || 0) + 1;
      return counts;
    }, {});
    setDashboardHistory({ ...firstPage, content:firstPage.content || [], statusCounts });
  }, []);

  useEffect(() => {
    if (!token) return;
    setLoading(true); setError('');
    Promise.all([loadProfile(), loadHistory(0), loadDashboardHistory()]).catch(e=>{ if(e.status===401){setToken(null);setTokenState(null);} else setError(e.message); }).finally(()=>setLoading(false));
  }, [token]);

  const openReview = async (id) => {
    setSelectedId(id); setPage('review'); setActiveTab('overview'); setLoading(true); setError('');
    try { const d=await api.details(id); setDetails(d); }
    catch(e){ setError(e.message); }
    finally { setLoading(false); }
  };
  const refreshHistory = async (pageNo=0) => { try { await loadHistory(pageNo); } catch(e){setError(e.message);} };
  const refreshDashboardHistory = async () => { try { await loadDashboardHistory(); } catch(e){setError(e.message);} };
  const handleAuth = async (mode, values) => {
    setAuthBusy(true); setError('');
    try {
      if (mode==='login' || mode==='register') {
        const data = mode==='login' ? await api.login({email:values.email,password:values.password}) : await api.register({name:values.name,email:values.email,password:values.password});
        setToken(data.accessToken); setTokenState(data.accessToken); setPage('overview');
      } else {
        await api.forgotPassword({email:values.email}); setAuthMode('forgot-sent');
      }
    } catch(e){ setError(e.message); } finally { setAuthBusy(false); }
  };
  const logout = async () => { try { await api.logout(); } catch {} setToken(null); setTokenState(null); setProfile(null); setDetails(null); setPage('overview'); };
  const removeReview = async (id) => {
    if (!window.confirm('Delete this review and all of its results?')) return;
    try { await api.deleteReview(id); notify('Review deleted'); if(selectedId===id){setSelectedId(null);setDetails(null);setPage('history');} await Promise.all([refreshHistory(),refreshDashboardHistory()]); }
    catch(e){notify(e.message);}
  };
  const downloadReport = async (format) => {
    try { const blob=await api.exportReport(selectedId,format); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`review-${selectedId}.${format==='markdown'?'md':format}`; a.click(); URL.revokeObjectURL(url); notify(`${format.toUpperCase()} report downloaded`); }
    catch(e){notify(e.message);}
  };
  const startReview = async (kind, payload) => {
    setLoading(true); setError('');
    try {
      const result = kind==='github' ? await api.submitGithub(payload) : kind==='zip' ? await api.submitZip(payload.file,payload.title) : kind==='files' ? await api.submitFiles(payload.files,payload.title) : await api.submitPasted(payload);
      setShowSubmit(false); notify('Review submitted. Analysis is starting.'); await Promise.all([refreshHistory(),refreshDashboardHistory()]); await openReview(result.id);
    } catch(e){setError(e.message);}
    finally{setLoading(false);}
  };

  if (!token) return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={handleAuth} busy={authBusy} error={error} />;

  return <div className="app-shell">
    <aside className={cx('sidebar',mobileNav&&'sidebar-open')}>
      <div className="brand"><div className="brand-mark"><BracketsCurly size={21} weight="bold"/></div><span>review<span className="brand-light">desk</span></span><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list">
        <button className={cx('nav-item',page==='overview'&&'active')} onClick={()=>{setPage('overview');setMobileNav(false)}}><LayoutDashboard size={18}/> Overview</button>
        <button className={cx('nav-item',page==='history'&&'active')} onClick={()=>{setPage('history');setMobileNav(false);refreshHistory(historyPage)}}><Clock size={18}/> Review history <span className="nav-count">{dashboardHistory.totalElements || 0}</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="plan-card"><div className="plan-icon"><ShieldCheck size={17}/></div><div><strong>Your code, reviewed.</strong><span>Static analysis + AI insights</span></div></div>
        <button className="user-switch" onClick={()=>setShowProfile(true)}><div className="avatar">{initials(profile?.name)}</div><div className="user-meta"><strong>{profile?.name || 'Your account'}</strong><span>{profile?.email || 'Profile settings'}</span></div><SlidersHorizontal size={16}/></button>
      </div>
    </aside>
    {mobileNav && <div className="mobile-scrim" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{page==='review'?'Review details':page==='history'?'Review history':page==='profile'?'Settings':'Overview'}</strong></div><div className="top-actions"><span className="api-indicator"><i/> API connected locally</span><button className="top-avatar" onClick={()=>setShowProfile(true)}>{initials(profile?.name)}</button></div></header>
      <div className="page-content">
        {error && <div className="global-error"><Warning size={17}/><span>{error}</span><button onClick={()=>setError('')}><X size={16}/></button></div>}
        {page==='overview' && <Overview history={dashboardHistory} profile={profile} loading={loading} onSubmit={()=>setShowSubmit(true)} onOpen={openReview} onHistory={()=>{setPage('history');refreshHistory(historyPage)}} />}
        {page==='history' && <HistoryPage history={history} loading={loading} search={search} setSearch={setSearch} status={statusFilter} setStatus={setStatusFilter} onSearch={()=>loadHistory(0)} onPage={loadHistory} onOpen={openReview} onDelete={removeReview} />}
        {page==='review' && <ReviewPage details={details} loading={loading} activeTab={activeTab} setActiveTab={setActiveTab} onBack={()=>setPage('history')} onExport={downloadReport} onDelete={()=>selectedId&&removeReview(selectedId)} onRefresh={()=>openReview(selectedId)} />}
      </div>
    </main>
    {showSubmit && <SubmitModal onClose={()=>setShowSubmit(false)} onSubmit={startReview} busy={loading}/>}
    {showProfile && <ProfileModal profile={profile} onClose={()=>setShowProfile(false)} onSave={async v=>{try{const p=await api.updateProfile(v);setProfile(p);notify('Profile updated');setShowProfile(false);}catch(e){notify(e.message);}}} onLogout={logout}/>}
    {toast && <div className="toast"><CheckCircle size={18}/>{toast}</div>}
  </div>;
}

function App() {
  return <Routes>
    <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    <Route path="*" element={<WorkspaceApp/>}/>
  </Routes>;
}

export default App;
