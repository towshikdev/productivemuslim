
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Goal, JournalEntry, View, GoalType, Countdown, Priority, ChronoItem, DisciplineLog, DailyAudit, SpiritualLog, NiyyahType, MotivationalQuote, DeepWorkSession } from './types';
import { Layout } from './components/Layout';
import { GoalCard } from './components/GoalCard';
import { CountdownCard } from './components/CountdownCard';
import { ConfirmModal } from './components/ConfirmModal';
import { MuhasabahModal } from './components/MuhasabahModal';
import { AuditLogView } from './components/AuditLogView';
import { DisciplineView } from './components/DisciplineView';
import { JournalView } from './components/JournalView'; 
import { GamesView } from './components/GamesView';
import { FocusMode } from './components/FocusMode';
import { SpiritualView } from './components/SpiritualView';
import { EisenhowerMatrixView } from './components/EisenhowerMatrixView';
import { SettingsView } from './components/SettingsView';
import { Plus, Save, X, Loader2, AlertTriangle, Terminal as TerminalIcon, Trash2, Filter, SortAsc, SortDesc, Calendar, Search, Flame, LayoutGrid, Hash, Activity, Edit2, Shield, Brain, Zap, Skull, CheckCircle, ShieldCheck, Heart, RotateCcw, Trophy, Star, Crown, Sword, Target, Timer, Award, Clock, Minimize2, Smile } from 'lucide-react';
import { format, isSameDay, eachDayOfInterval, endOfToday, differenceInDays } from 'date-fns';

const toLocalISOString = (date: string | Date) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

const App: React.FC = () => {
  // Fix: Session type handled as any to avoid import errors
  const [session, setSession] = useState<any>(null);
  const [view, setView] = useState<View>('dashboard');
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);
  
  const [fontSize, setFontSize] = useState(() => {
      const saved = localStorage.getItem('app_font_size');
      return saved ? parseInt(saved) : 100;
  });

  useEffect(() => {
      document.documentElement.style.fontSize = `${fontSize}%`;
      localStorage.setItem('app_font_size', fontSize.toString());
  }, [fontSize]);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [disciplineLogs, setDisciplineLogs] = useState<DisciplineLog[]>([]);
  const [dailyAudits, setDailyAudits] = useState<DailyAudit[]>([]);
  const [deepWorkSessions, setDeepWorkSessions] = useState<DeepWorkSession[]>([]);
  const [motivationalQuotes, setMotivationalQuotes] = useState<MotivationalQuote[]>([]);
  
  const [dataError, setDataError] = useState<string | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(false);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalDesc, setNewGoalDesc] = useState('');
  const [newGoalType, setNewGoalType] = useState<GoalType>('short');
  const [newGoalPriority, setNewGoalPriority] = useState<Priority>('medium');
  const [newGoalNiyyah, setNewGoalNiyyah] = useState<NiyyahType>('Provision (Money) - Rizq');
  const [newGoalDate, setNewGoalDate] = useState('');

  const handleOpenGoalModal = (goal: Goal | null) => {
    if (goal) {
      setEditingGoal(goal);
      setNewGoalTitle(goal.title);
      setNewGoalDesc(goal.description || '');
      setNewGoalType(goal.type);
      setNewGoalPriority(goal.priority);
      setNewGoalNiyyah(goal.niyyah || 'Provision (Money) - Rizq');
      setNewGoalDate(goal.target_date ? toLocalISOString(goal.target_date) : '');
    } else {
      setEditingGoal(null);
      setNewGoalTitle('');
      setNewGoalDesc('');
      setNewGoalType('short');
      setNewGoalPriority('medium');
      setNewGoalNiyyah('Provision (Money) - Rizq');
      setNewGoalDate('');
    }
    setIsGoalModalOpen(true);
  };

  const [filterType, setFilterType] = useState<'all' | GoalType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed'>('all');

  const filteredGoals = useMemo(() => {
    return goals.filter(g => {
      const typeMatch = filterType === 'all' || g.type === filterType;
      const statusMatch = filterStatus === 'all' || (filterStatus === 'completed' ? g.completed : !g.completed);
      return typeMatch && statusMatch;
    });
  }, [goals, filterType, filterStatus]);

  const [fullscreenTimer, setFullscreenTimer] = useState<ChronoItem | null>(null);

  const [isJournalEditModalOpen, setIsJournalEditModalOpen] = useState(false);
  const [editingJournalEntry, setEditingJournalEntry] = useState<JournalEntry | null>(null);
  const [editJournalContent, setEditJournalContent] = useState('');
  const [editJournalMood, setEditJournalMood] = useState('neutral');

  const [isCountdownModalOpen, setIsCountdownModalOpen] = useState(false);
  const [editingCountdown, setEditingCountdown] = useState<Countdown | null>(null);
  const [newCountdownTitle, setNewCountdownTitle] = useState('');
  const [newCountdownDate, setNewCountdownDate] = useState('');

  const [isMuhasabahModalOpen, setIsMuhasabahModalOpen] = useState(false);
  const [editingAudit, setEditingAudit] = useState<DailyAudit | null>(null);

  const [deleteState, setDeleteState] = useState<{
    isOpen: boolean;
    type: 'goal' | 'journal' | 'countdown' | 'audit' | 'discipline' | 'goals';
    id: number;
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    // Fix: Initial session check with any casting
    (supabase.auth as any).getSession().then(({ data: { session } }: any) => {
      setSession(session);
      setLoading(false);
      if (session) fetchData(session.user.id);
    });

    // Fix: Handle auth state changes with any casting
    const {
      data: { subscription },
    } = (supabase.auth as any).onAuthStateChange((event: string, session: any) => {
      setSession(session);
      
      // CRITICAL: Detect if we arrived via a password reset link
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setView('settings'); // Force user to settings to change password
      }

      if (session) fetchData(session.user.id);
      else {
          // Clear data on sign out
          setGoals([]);
          setJournalEntries([]);
          setCountdowns([]);
          setDisciplineLogs([]);
          setDailyAudits([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchData = async (userId: string) => {
    setIsDataLoading(true);
    setDataError(null);
    try {
      // PROD RULE: Explicitly filter by user_id for multi-user safety
      const { data: goalsData } = await supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      const { data: journalData } = await supabase.from('journal').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      const { data: countdownData } = await supabase.from('countdowns').select('*').eq('user_id', userId);
      const { data: disciplineData } = await supabase.from('discipline_logs').select('*').eq('user_id', userId).order('log_date', { ascending: false });
      const { data: auditData } = await supabase.from('daily_audits').select('*').eq('user_id', userId).order('date', { ascending: false });
      const { data: dwData } = await supabase.from('deep_work_sessions').select('*').eq('user_id', userId).order('completed_at', { ascending: false });
      const { data: motivationData } = await supabase.from('motivational_corner').select('*').eq('user_id', userId).order('created_at', { ascending: false });

      setGoals(goalsData || []);
      setJournalEntries(journalData || []);
      setCountdowns(countdownData || []);
      setDisciplineLogs(disciplineData || []);
      setDailyAudits(auditData || []);
      setDeepWorkSessions(dwData || []);
      setMotivationalQuotes(motivationData || []);

    } catch (error: any) {
      console.error('Error fetching data:', error);
      setDataError(error.message || 'Failed to connect to global vault.');
    } finally {
      setIsDataLoading(false);
    }
  };

  const handleSaveMotivationalQuote = async (quote: string, author: string) => {
      if (!session) return;
      try {
          const payload = { user_id: session.user.id, quote, author };
          const { data, error } = await supabase.from('motivational_corner').insert([payload]).select();
          if (error) throw error;
          if (data) setMotivationalQuotes([data[0], ...motivationalQuotes]);
      } catch (err: any) {
          console.error("Failed to save quote", err);
      }
  }

  const handleCompleteDeepWork = async (objective: string, duration: number) => {
      if (!session) return;
      try {
          const { data, error } = await supabase.from('deep_work_sessions').insert([{
              user_id: session.user.id,
              objective_title: objective,
              duration_minutes: duration
          }]).select();
          if (error) throw error;
          if (data) setDeepWorkSessions([data[0], ...deepWorkSessions]);
      } catch (err) {
          console.error("Failed to log session", err);
      }
  };

  const handleSaveAudit = async (auditData: any) => {
      if (!session) return;
      try {
          const existingForDate = dailyAudits.find(a => a.date === auditData.date);
          const payload = { ...auditData, user_id: session.user.id, id: editingAudit?.id || existingForDate?.id };
          const { data, error } = await supabase.from('daily_audits').upsert(payload, { onConflict: 'user_id, date' }).select().single();
          if (error) throw error;
          if (data) {
              const exists = dailyAudits.some(a => a.id === data.id);
              if (exists) setDailyAudits(dailyAudits.map(a => a.id === data.id ? data : a));
              else setDailyAudits([data, ...dailyAudits].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
          }
          setIsMuhasabahModalOpen(false);
          setEditingAudit(null);
      } catch (error: any) { alert(error.message); }
  };

  const todayAudit = useMemo(() => {
      const today = new Date().toISOString().split('T')[0];
      return dailyAudits.find(a => a.date === today);
  }, [dailyAudits]);

  const handleSaveDisciplineLog = async (logData: any) => {
      if (!session) return;
      try {
          const payload = {
              user_id: session.user.id, log_date: new Date().toISOString(), is_relapse: logData.status === 'relapse',
              mood: logData.mood, notes: logData.notes, trigger: logData.status === 'relapse' ? logData.trigger : null,
              relapse_why: logData.status === 'relapse' ? logData.why : null, relapse_how: logData.status === 'relapse' ? logData.how : null,
          };
          const { data, error } = await supabase.from('discipline_logs').insert([payload]).select();
          if (error) throw error;
          if (data) setDisciplineLogs([data[0], ...disciplineLogs]);
      } catch (error: any) { alert(error.message); }
  };

  const handleUpdateDisciplineLog = async (id: number, logData: any) => {
      if (!session) return;
      try {
          const payload = {
              is_relapse: logData.status === 'relapse', mood: logData.mood, notes: logData.notes,
              trigger: logData.status === 'relapse' ? logData.trigger : null, relapse_why: logData.status === 'relapse' ? logData.why : null,
              relapse_how: logData.status === 'relapse' ? logData.how : null,
          };
          const { data, error } = await supabase.from('discipline_logs').update(payload).eq('id', id).select();
          if (error) throw error;
          if (data) setDisciplineLogs(disciplineLogs.map(l => l.id === id ? data[0] : l));
      } catch (error: any) { alert(error.message); }
  };

  const handleSaveGoal = async () => {
    if (!newGoalTitle.trim() || !session) return;
    try {
      const payload: any = { user_id: session.user.id, title: newGoalTitle, description: newGoalDesc, type: newGoalType, priority: newGoalPriority, niyyah: newGoalNiyyah };
      if (newGoalDate) payload.target_date = new Date(newGoalDate).toISOString();
      else payload.target_date = null;
      let error, data;
      if (editingGoal) {
          const result = await supabase.from('goals').update(payload).eq('id', editingGoal.id).select();
          error = result.error; data = result.data;
          if (!error && data) setGoals(goals.map(g => g.id === editingGoal.id ? data[0] : g));
      } else {
          payload.completed = false;
          payload.quadrant = newGoalPriority === 'high' ? 'q1' : newGoalPriority === 'medium' ? 'q2' : 'q3';
          const result = await supabase.from('goals').insert([payload]).select();
          error = result.error; data = result.data;
          if (!error && data) setGoals([data[0], ...goals]);
      }
      if (error) throw error;
      setIsGoalModalOpen(false); setEditingGoal(null);
    } catch (error: any) { alert(error.message); }
  };

  const toggleGoal = async (id: number, currentStatus: boolean) => {
    try {
      const { error } = await supabase.from('goals').update({ completed: !currentStatus }).eq('id', id);
      if (error) throw error;
      setGoals(goals.map(g => g.id === id ? { ...g, completed: !currentStatus } : g));
    } catch (error: any) { alert(`Failed to update: ${error.message}`); }
  };

  const handleSaveJournalEntry = async (content: string, mood: string) => {
    if (!session) return;
    try {
      const { data, error = null } = await supabase.from('journal').insert([{ user_id: session.user.id, content, mood }]).select();
      if (error) throw error;
      if (data) setJournalEntries([data[0], ...journalEntries]);
    } catch (error: any) { alert(error.message); }
  };

  const handleUpdateJournalEntry = async () => {
    if (!editingJournalEntry || !editJournalContent.trim() || !session) return;
    try {
      const { data, error = null } = await supabase
        .from('journal')
        .update({ content: editJournalContent, mood: editJournalMood })
        .eq('id', editingJournalEntry.id)
        .select();
      if (error) throw error;
      if (data) {
        setJournalEntries(journalEntries.map(e => e.id === editingJournalEntry.id ? data[0] : e));
      }
      setIsJournalEditModalOpen(false);
      setEditingJournalEntry(null);
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleSaveCountdown = async () => {
    if (!newCountdownTitle.trim() || !newCountdownDate || !session) return;
    try {
        const payload = { user_id: session.user.id, title: newCountdownTitle, target_date: new Date(newCountdownDate).toISOString() };
        let error, data;
        if (editingCountdown) {
             const result = await supabase.from('countdowns').update(payload).eq('id', editingCountdown.id).select();
             error = result.error; data = result.data;
             if (!error && data) setCountdowns(countdowns.map(c => c.id === editingCountdown.id ? data[0] : c));
        } else {
             const result = await supabase.from('countdowns').insert([{ ...payload, pinned: false }]).select();
             error = result.error; data = result.data;
             if (!error && data) setCountdowns([...countdowns, data[0]]);
        }
        if (error) throw error;
        setIsCountdownModalOpen(false); setEditingCountdown(null);
    } catch (error: any) { alert(error.message); }
  };

  const executeDelete = async () => {
    if (!deleteState) return;
    const { type, id } = deleteState;
    
    let tableName = '';
    if (type === 'audit') tableName = 'daily_audits';
    else if (type === 'discipline') tableName = 'discipline_logs';
    else if (type === 'countdown') tableName = 'countdowns';
    else if (type === 'goal' || type === 'goals') tableName = 'goals';
    else if (type === 'journal') tableName = 'journal';

    if (!tableName) return;

    try {
        const { error } = await supabase.from(tableName).delete().eq('id', id);
        if (error) throw error;
        
        if (tableName === 'goals') setGoals(prev => prev.filter(g => g.id !== id));
        else if (tableName === 'journal') setJournalEntries(prev => prev.filter(e => e.id !== id));
        else if (tableName === 'countdowns') setCountdowns(prev => prev.filter(c => c.id !== id));
        else if (tableName === 'daily_audits') setDailyAudits(prev => prev.filter(a => a.id !== id));
        else if (tableName === 'discipline_logs') setDisciplineLogs(prev => prev.filter(l => l.id !== id));
    } catch (error: any) { 
        alert(`Failed to delete: ${error.message}`); 
    } finally { 
        setDeleteState(null); 
    }
  };

  const xpStats = useMemo(() => {
      let totalXP = 0;
      goals.forEach(g => { if (g.completed) { totalXP += g.type === 'instant' ? 15 : g.type === 'short' ? 50 : 200; } });
      const level = Math.floor(totalXP / 500) + 1;
      const progressPercent = ((totalXP % 500) / 500) * 100;
      let title = level >= 50 ? "Guide" : level >= 20 ? "Master" : level >= 10 ? "Leader" : level >= 5 ? "Student" : "Seeker";
      return { totalXP, level, progressPercent, title };
  }, [goals]);

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center text-primary"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  if (!session) return <Auth />;

  const handleOpenMuhasabah = (audit: DailyAudit | null = null) => {
    setEditingAudit(audit);
    setIsMuhasabahModalOpen(true);
  };

  return (
    <Layout 
      currentView={view} 
      onChangeView={(v) => { setView(v); if(v !== 'settings') setRecoveryMode(false); }} 
      // Fix: Casting auth to any for signOut
      onSignOut={() => (supabase.auth as any).signOut()} 
      fontSize={fontSize} 
      onIncreaseFont={() => setFontSize(p => Math.min(p + 5, 130))} 
      onDecreaseFont={() => setFontSize(p => Math.max(p - 5, 75))}
      session={session}
    >
      <div className="max-w-7xl mx-auto">
        {view === 'dashboard' && <Dashboard session={session} goals={goals} entries={journalEntries} countdowns={countdowns} disciplineLogs={disciplineLogs} onOpenMuhasabah={handleOpenMuhasabah} todayAudit={todayAudit || null} motivationalQuotes={motivationalQuotes} onSaveQuote={handleSaveMotivationalQuote} />}
        {view === 'audit_log' && <AuditLogView audits={dailyAudits} onEdit={(a) => {setEditingAudit(a); setIsMuhasabahModalOpen(true);}} onDelete={(id) => setDeleteState({isOpen: true, type: 'audit', id, title: 'Delete Log?', message: 'Record will be removed.'})} onAddNew={() => handleOpenMuhasabah(null)} />}
        {view === 'discipline' && <DisciplineView logs={disciplineLogs} onSave={handleSaveDisciplineLog} onUpdate={handleUpdateDisciplineLog} onDelete={(id) => setDeleteState({isOpen: true, type: 'discipline', id, title: 'Delete Log?', message: 'Permanently removed.'})} />}
        {view === 'journal' && <JournalView entries={journalEntries} onSave={handleSaveJournalEntry} onEdit={(e) => {setEditingJournalEntry(e); setEditJournalContent(e.content); setEditJournalMood(e.mood || 'neutral'); setIsJournalEditModalOpen(true);}} onDelete={(id) => setDeleteState({isOpen: true, type: 'journal', id, title: 'Delete?', message: 'Permanently erased.'})} />}
        {view === 'games' && <GamesView />}
        {view === 'spiritual' && <SpiritualView session={session} />}
        {view === 'settings' && <SettingsView recoveryMode={recoveryMode} onCompleteRecovery={() => setRecoveryMode(false)} />}
        {view === 'matrix' && <EisenhowerMatrixView goals={goals} onMoveGoal={async (id, q) => { setGoals(goals.map(g => g.id === id ? {...g, quadrant: q} : g)); await supabase.from('goals').update({quadrant: q}).eq('id', id); }} onToggleGoal={toggleGoal} onDeleteGoal={(id) => setDeleteState({isOpen: true, type: 'goal', id, title: 'Delete Goal?', message: 'Action cannot be undone.'})} />}
        {view === 'focus' && <FocusMode goals={goals} countdowns={countdowns} deepWorkSessions={deepWorkSessions} onCompleteSession={handleCompleteDeepWork} onNewCountdown={() => setIsCountdownModalOpen(true)} onEditCountdown={(c) => {setEditingCountdown(c); setNewCountdownTitle(c.title); setNewCountdownDate(toLocalISOString(c.target_date)); setIsCountdownModalOpen(true);}} onDeleteCountdown={(id) => setDeleteState({isOpen: true, type: 'countdown', id, title: 'Delete?', message: 'Removed.'})} onDeleteGoal={(id) => setDeleteState({isOpen: true, type: 'goal', id, title: 'Delete?', message: 'Action is permanent.'})} onTogglePin={async (id, p) => { setCountdowns(countdowns.map(c => c.id === id ? {...c, pinned: !p} : c)); await supabase.from('countdowns').update({pinned: !p}).eq('id', id); }} onEditGoal={handleOpenGoalModal} onFullScreen={setFullscreenTimer} />}
        {view === 'goals' && (
          <div className="animate-fade-in">
            <div className="mb-8 p-6 bg-surface border border-border rounded-2xl relative overflow-hidden">
                <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-primary to-accent transition-all duration-1000" style={{ width: `${xpStats.progressPercent}%` }}></div>
                <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-background border-2 border-primary flex items-center justify-center relative">
                            <Crown className="w-8 h-8 text-primary" />
                            <div className="absolute -bottom-2 bg-primary text-black text-[10px] font-bold px-2 py-0.5 rounded-full">LVL {xpStats.level}</div>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white tracking-tight">{xpStats.title}</h2>
                            <div className="flex items-center gap-2 text-sm text-muted"><Trophy className="w-3 h-3 text-primary" /><span>{xpStats.totalXP} Points</span></div>
                        </div>
                    </div>
                    <button onClick={() => handleOpenGoalModal(null)} className="bg-primary hover:bg-amber-500 text-black font-bold py-3 px-6 rounded-lg flex items-center gap-2 transition-all transform hover:scale-105 shadow-lg"><Plus className="w-5 h-5" />New Goal</button>
                </div>
            </div>

            <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between bg-surface/30 p-4 rounded-xl border border-border">
              <div className="flex gap-2">
                <button 
                  onClick={() => setFilterType('all')} 
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filterType === 'all' ? 'bg-white text-black border-white' : 'text-muted border-border hover:text-white'}`}
                >
                  All Types
                </button>
                {(['long', 'short', 'instant'] as GoalType[]).map(t => (
                  <button 
                    key={t}
                    onClick={() => setFilterType(t)} 
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all capitalize ${filterType === t ? 'bg-primary text-black border-primary' : 'text-muted border-border hover:text-white'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setFilterStatus('all')} 
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filterStatus === 'all' ? 'bg-white text-black border-white' : 'text-muted border-border hover:text-white'}`}
                >
                  All Status
                </button>
                <button 
                  onClick={() => setFilterStatus('pending')} 
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filterStatus === 'pending' ? 'bg-secondary text-white border-secondary' : 'text-muted border-border hover:text-white'}`}
                >
                  Pending
                </button>
                <button 
                  onClick={() => setFilterStatus('completed')} 
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filterStatus === 'completed' ? 'bg-green-500 text-white border-green-500' : 'text-muted border-border hover:text-white'}`}
                >
                  Completed
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGoals.map(goal => <GoalCard key={goal.id} goal={goal} onToggle={toggleGoal} onDelete={(id) => setDeleteState({isOpen: true, type: 'goal', id, title: 'Delete Goal?', message: 'Action cannot be undone.'})} onEdit={handleOpenGoalModal} />)}
              {filteredGoals.length === 0 && (
                <div className="col-span-full py-20 text-center bg-surface border border-dashed border-border rounded-xl text-muted">
                  No matching goals found.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {fullscreenTimer && <ZenTimer item={fullscreenTimer} onClose={() => setFullscreenTimer(null)} />}
      {isMuhasabahModalOpen && <MuhasabahModal isOpen={isMuhasabahModalOpen} onClose={() => setIsMuhasabahModalOpen(false)} onSave={handleSaveAudit} initialData={editingAudit} />}
      
      {/* RESPONSIVE GOAL MODAL */}
      {isGoalModalOpen && <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-start md:items-center justify-center z-[100] p-2 sm:p-4 overflow-y-auto">
        <div className="bg-[#1c1c21] border border-white/5 rounded-2xl w-full max-w-lg p-5 sm:p-8 shadow-2xl animate-fade-in-up my-4 md:my-0 max-h-fit md:max-h-[95vh] overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-6 sm:mb-8">
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{editingGoal ? 'Edit Goal' : 'New Goal'}</h3>
            <button onClick={() => setIsGoalModalOpen(false)} className="text-muted hover:text-white transition-colors p-2">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-4 sm:space-y-6">
            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-2">Title</label>
              <input 
                type="text" 
                value={newGoalTitle} 
                onChange={(e) => setNewGoalTitle(e.target.value)} 
                className="w-full bg-[#0d0d10] border border-white/5 rounded-lg p-3 sm:p-3.5 text-sm sm:text-base text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-primary/50" 
                placeholder="e.g. Get 100 users" 
                autoFocus 
              />
            </div>

            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-2">
                <Heart className="w-3 h-3 text-accent" /> Intention - <span className="italic font-normal lowercase">Why?</span>
              </label>
              <select 
                value={newGoalNiyyah} 
                onChange={(e) => setNewGoalNiyyah(e.target.value as NiyyahType)} 
                className="w-full bg-[#0d0d10] border border-accent/50 rounded-lg p-3 sm:p-3.5 text-sm sm:text-base text-white appearance-none cursor-pointer focus:outline-none"
              >
                <option value="Provision (Money) - Rizq">Provision (Money) - Rizq</option>
                <option value="Excellence - Ihsan">Excellence - Ihsan</option>
                <option value="Service - Khidmah">Service - Khidmah</option>
                <option value="Worship - Ibadah">Worship - Ibadah</option>
                <option value="Self Growth - Tazkiyah">Self Growth - Tazkiyah</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-2">Description (Optional)</label>
              <textarea 
                value={newGoalDesc} 
                onChange={(e) => setNewGoalDesc(e.target.value)} 
                className="w-full bg-[#0d0d10] border border-white/5 rounded-lg p-3 sm:p-3.5 text-sm sm:text-base text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-primary/50 h-20 sm:h-24 resize-none" 
                placeholder="Details..." 
              />
            </div>

            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-2">
                <Calendar className="w-3 h-3" /> Deadline (Optional)
              </label>
              <input 
                type="datetime-local" 
                value={newGoalDate} 
                onChange={(e) => setNewGoalDate(e.target.value)} 
                className="w-full bg-[#0d0d10] border border-white/5 rounded-lg p-3 sm:p-3.5 text-sm sm:text-base text-white [color-scheme:dark] focus:outline-none" 
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-3">Time Type</label>
                <div className="grid grid-cols-3 sm:grid-cols-1 gap-2">
                  {(['instant', 'short', 'long'] as GoalType[]).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setNewGoalType(type)}
                      className={`w-full py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border ${newGoalType === type ? 'bg-primary text-black border-primary' : 'bg-black/40 text-muted border-white/5 hover:border-primary/30'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-bold text-muted uppercase tracking-wider mb-3">Priority</label>
                <div className="grid grid-cols-3 sm:grid-cols-1 gap-2">
                  {(['high', 'medium', 'low'] as Priority[]).map(prio => (
                    <button
                      key={prio}
                      type="button"
                      onClick={() => setNewGoalPriority(prio)}
                      className={`w-full py-2.5 rounded-lg text-[10px] font-black tracking-wider transition-all border ${newGoalPriority === prio ? 'bg-primary text-black border-primary' : 'bg-black/40 text-muted border-white/5 hover:border-primary/30'}`}
                    >
                      {prio === 'high' ? 'High' : prio === 'medium' ? 'Med' : 'Low'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button 
              onClick={handleSaveGoal} 
              className="w-full bg-white text-black font-black py-4 rounded-xl text-xs sm:text-sm uppercase tracking-widest hover:bg-gray-200 transition-all shadow-xl mt-4"
            >
              {editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </div>
      </div>}

      {/* RESPONSIVE JOURNAL EDIT MODAL */}
      {isJournalEditModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-start md:items-center justify-center z-[100] p-2 sm:p-4 overflow-y-auto">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl animate-fade-in-up my-4 md:my-0">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-secondary/20 rounded-lg">
                  <Edit2 className="w-5 h-5 text-secondary" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white">Edit Journal</h3>
              </div>
              <button onClick={() => setIsJournalEditModalOpen(false)} className="text-muted hover:text-white transition-colors p-2">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Smile className="w-3 h-3 text-yellow-500" /> Feeling
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['productive', 'neutral', 'drained', 'inspired'].map(m => (
                    <button
                      key={m}
                      onClick={() => setEditJournalMood(m)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all capitalize ${editJournalMood === m ? 'bg-secondary text-white border-secondary' : 'bg-background border-border text-muted hover:text-white'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-3">Reflections</label>
                <textarea
                  value={editJournalContent}
                  onChange={(e) => setEditJournalContent(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-4 text-sm sm:text-base text-text focus:outline-none focus:ring-2 focus:ring-secondary/50 h-40 sm:h-48 resize-none leading-relaxed"
                  placeholder="What's on your mind?"
                />
              </div>
              <button
                onClick={handleUpdateJournalEntry}
                className="w-full bg-secondary hover:bg-blue-600 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-secondary/20 uppercase tracking-widest text-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESPONSIVE COUNTDOWN MODAL */}
      {isCountdownModalOpen && <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-start md:items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
        <div className="bg-surface border border-border rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl animate-fade-in-up my-4 md:my-0">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg sm:text-xl font-bold text-white">Target Timer</h3>
                <button onClick={() => setIsCountdownModalOpen(false)} className="p-2 text-muted hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>
            <div className="space-y-4">
                <input type="text" value={newCountdownTitle} onChange={(e) => setNewCountdownTitle(e.target.value)} className="w-full bg-background border border-border rounded-lg p-3 text-sm sm:text-base text-white" placeholder="Label..." autoFocus />
                <input type="datetime-local" value={newCountdownDate} onChange={(e) => setNewCountdownDate(e.target.value)} className="w-full bg-background border border-border rounded-lg p-3 text-sm sm:text-base text-white [color-scheme:dark]" />
                <button onClick={handleSaveCountdown} className="w-full bg-accent text-white font-black py-4 rounded-xl text-xs uppercase tracking-widest mt-2">Activate Timer</button>
            </div>
        </div>
      </div>}
      {deleteState && <ConfirmModal isOpen={deleteState.isOpen} title={deleteState.title} message={deleteState.message} onClose={() => setDeleteState(null)} onConfirm={executeDelete} />}
    </Layout>
  );
};

const ZenTimer: React.FC<{ item: ChronoItem; onClose: () => void }> = ({ item, onClose }) => {
    const [timeLeft, setTimeLeft] = useState<{days: number, hours: number, minutes: number, seconds: number} | null>(null);
    useEffect(() => {
        const interval = setInterval(() => {
            const diff = new Date(item.target_date).getTime() - new Date().getTime();
            if (diff > 0) setTimeLeft({ days: Math.floor(diff / 86400000), hours: Math.floor((diff / 3600000) % 24), minutes: Math.floor((diff / 60000) % 60), seconds: Math.floor((diff / 1000) % 60) });
            else setTimeLeft(null);
        }, 1000);
        return () => clearInterval(interval);
    }, [item.target_date]);
    return (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center text-white animate-fade-in">
            <button onClick={onClose} className="absolute top-8 right-8 p-3 text-gray-500 hover:text-white hover:bg-white/10 rounded-full transition-all"><Minimize2 className="w-8 h-8" /></button>
            <div className="text-center p-4">
                <div className="mb-12"><span className="text-xl text-gray-500 uppercase tracking-widest mb-2 block font-medium">Target Lock</span><h1 className="text-4xl md:text-6xl font-bold">{item.title}</h1></div>
                {timeLeft ? (
                  <div className="flex flex-wrap justify-center gap-4 md:gap-24">
                    <div className="flex flex-col"><span className="text-5xl md:text-9xl font-mono font-bold">{timeLeft.days}</span><span className="text-[10px] md:text-sm text-gray-500 uppercase mt-4">Days</span></div>
                    <div className="flex flex-col"><span className="text-5xl md:text-9xl font-mono font-bold">{timeLeft.hours.toString().padStart(2,'0')}</span><span className="text-[10px] md:text-sm text-gray-500 uppercase mt-4">Hours</span></div>
                    <div className="flex flex-col"><span className="text-5xl md:text-9xl font-mono font-bold">{timeLeft.minutes.toString().padStart(2,'0')}</span><span className="text-[10px] md:text-sm text-gray-500 uppercase mt-4">Mins</span></div>
                    <div className="flex flex-col"><span className="text-5xl md:text-9xl font-mono font-bold text-gray-400">{timeLeft.seconds.toString().padStart(2,'0')}</span><span className="text-[10px] md:text-sm text-gray-500 uppercase mt-4">Secs</span></div>
                  </div>
                ) : <h2 className="text-6xl md:text-9xl font-bold text-red-500 uppercase tracking-tighter">Expired</h2>}
            </div>
        </div>
    );
};

export default App;
