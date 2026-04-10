/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link, 
  useNavigate,
  useParams
} from 'react-router-dom';
import { 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  getDoc,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  Timestamp,
  updateDoc
} from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gamepad2, 
  Sword, 
  Trophy, 
  User as UserIcon, 
  Code, 
  Palette, 
  MessageSquare, 
  Briefcase,
  Zap,
  Shield,
  Star,
  ChevronRight,
  LogOut,
  Plus,
  Timer,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { auth, db, signInWithGoogle, logout } from './firebase';
import { cn } from './lib/utils';
import { UserProfile, Quest, Submission, Battle, SkillCategory, Tier } from './types';
import { evaluateSubmission } from './services/geminiService';

// --- Components ---

const ProgressBar = ({ value, max, label, color = "bg-cyan-500" }: { value: number, max: number, label: string, color?: string }) => (
  <div className="w-full space-y-1">
    <div className="flex justify-between text-[10px] uppercase tracking-wider font-mono text-gray-400">
      <span>{label}</span>
      <span>{value} / {max} XP</span>
    </div>
    <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${(value / max) * 100}%` }}
        className={cn("h-full shadow-[0_0_10px_rgba(0,0,0,0.5)]", color)}
      />
    </div>
  </div>
);

const StatCard = ({ icon: Icon, label, value, color }: { icon: any, label: string, value: number, color: string }) => (
  <div className="bg-gray-900/50 border border-gray-800 p-3 rounded-lg flex items-center gap-3">
    <div className={cn("p-2 rounded-md", color)}>
      <Icon size={16} className="text-white" />
    </div>
    <div>
      <div className="text-[10px] uppercase text-gray-500 font-mono">{label}</div>
      <div className="text-lg font-bold text-white">{value}</div>
    </div>
  </div>
);

const NavItem = ({ to, icon: Icon, label, active }: { to: string, icon: any, label: string, active?: boolean }) => (
  <Link 
    to={to}
    className={cn(
      "flex flex-col items-center gap-1 p-2 transition-all duration-200",
      active ? "text-cyan-400" : "text-gray-500 hover:text-gray-300"
    )}
  >
    <Icon size={20} />
    <span className="text-[10px] uppercase font-bold tracking-tighter">{label}</span>
    {active && (
      <motion.div 
        layoutId="nav-underline"
        className="h-0.5 w-full bg-cyan-400 mt-1 shadow-[0_0_8px_#22d3ee]"
      />
    )}
  </Link>
);

// --- Pages ---

const Dashboard = ({ profile }: { profile: UserProfile }) => {
  const [quests, setQuests] = useState<Quest[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'quests'), (snap) => {
      setQuests(snap.docs.map(d => ({ id: d.id, ...d.data() } as Quest)));
    });
    return unsub;
  }, []);

  return (
    <div className="space-y-8 pb-24">
      {/* Hero HUD */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 to-black border border-gray-800 p-6 shadow-2xl">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Gamepad2 size={120} />
        </div>
        
        <div className="flex flex-col md:flex-row gap-6 items-center">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-cyan-500/20 border-2 border-cyan-500 flex items-center justify-center overflow-hidden shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              {profile.photoURL ? (
                <img src={profile.photoURL} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <UserIcon size={40} className="text-cyan-400" />
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 bg-yellow-500 text-black text-[10px] font-black px-2 py-0.5 rounded border border-black uppercase">
              {profile.tier}
            </div>
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left">
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight">{profile.displayName}</h1>
              <p className="text-gray-400 font-mono text-xs uppercase">Player Level: {Math.floor(profile.xp / 1000) + 1}</p>
            </div>
            <ProgressBar value={profile.xp % 1000} max={1000} label="Experience Points" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <StatCard icon={Code} label="Coding" value={profile.skills.coding} color="bg-blue-600" />
          <StatCard icon={Palette} label="Design" value={profile.skills.design} color="bg-purple-600" />
          <StatCard icon={MessageSquare} label="Comm" value={profile.skills.communication} color="bg-green-600" />
          <StatCard icon={Briefcase} label="Business" value={profile.skills.business} color="bg-orange-600" />
        </div>
      </section>

      {/* Quest Board */}
      <section className="space-y-4">
        <div className="flex justify-between items-end">
          <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
            <Zap className="text-yellow-500" size={20} />
            Active Missions
          </h2>
          <Link to="/quests" className="text-xs font-bold text-cyan-400 hover:underline uppercase">View All</Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quests.slice(0, 4).map((quest) => (
            <Link 
              key={quest.id} 
              to={`/quests/${quest.id}`}
              className="group bg-gray-900/40 border border-gray-800 p-4 rounded-xl hover:border-cyan-500/50 transition-all duration-300 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-2 opacity-5 group-hover:opacity-10 transition-opacity">
                {quest.category === 'coding' && <Code size={40} />}
                {quest.category === 'design' && <Palette size={40} />}
              </div>
              <div className="flex justify-between items-start mb-2">
                <span className={cn(
                  "text-[10px] font-black px-2 py-0.5 rounded uppercase",
                  quest.difficulty === 'Beginner' ? "bg-green-500/20 text-green-400" :
                  quest.difficulty === 'Intermediate' ? "bg-yellow-500/20 text-yellow-400" :
                  "bg-red-500/20 text-red-400"
                )}>
                  {quest.difficulty}
                </span>
                <span className="text-xs font-mono text-cyan-400">+{quest.xpReward} XP</span>
              </div>
              <h3 className="text-white font-bold mb-1">{quest.title}</h3>
              <p className="text-gray-500 text-xs line-clamp-2">{quest.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Live Battles Teaser */}
      <section className="bg-red-500/10 border border-red-500/20 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2 justify-center md:justify-start">
            <Sword className="text-red-500" size={24} />
            Skill Battles
          </h2>
          <p className="text-gray-400 text-sm">Challenge other players in real-time 1v1 skill duels. Prove you're the best.</p>
        </div>
        <Link 
          to="/battles"
          className="bg-red-600 hover:bg-red-500 text-white font-black px-8 py-3 rounded-lg uppercase tracking-widest shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all active:scale-95"
        >
          Enter Arena
        </Link>
      </section>
    </div>
  );
};

const QuestDetail = ({ user }: { user: User }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quest, setQuest] = useState<Quest | null>(null);
  const [submission, setSubmission] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number, feedback: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, 'quests', id), (snap) => {
      if (snap.exists()) setQuest({ id: snap.id, ...snap.data() } as Quest);
    });
    return unsub;
  }, [id]);

  const handleSubmit = async () => {
    if (!quest || !submission || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const evaluation = await evaluateSubmission(quest.category, quest.task, submission);
      setResult(evaluation);
      
      // Save submission
      await addDoc(collection(db, 'submissions'), {
        questId: quest.id,
        userId: user.uid,
        content: submission,
        status: 'evaluated',
        score: evaluation.score,
        feedback: evaluation.feedback,
        timestamp: Timestamp.now()
      });

      // Update user XP
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const currentData = userSnap.data() as UserProfile;
        const earnedXp = Math.floor((evaluation.score / 100) * quest.xpReward);
        await updateDoc(userRef, {
          xp: currentData.xp + earnedXp,
          [`skills.${quest.category}`]: currentData.skills[quest.category] + Math.floor(evaluation.score / 10)
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!quest) return <div className="p-12 text-center text-gray-500 animate-pulse">Loading Mission Data...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-24">
      <header className="space-y-4">
        <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-white flex items-center gap-1 text-xs uppercase font-bold">
          <ChevronRight className="rotate-180" size={16} /> Back
        </button>
        <div className="flex justify-between items-start">
          <h1 className="text-3xl font-black text-white uppercase tracking-tight">{quest.title}</h1>
          <div className="text-right">
            <div className="text-cyan-400 font-black text-xl">+{quest.xpReward} XP</div>
            <div className="text-[10px] text-gray-500 uppercase font-mono">{quest.difficulty}</div>
          </div>
        </div>
        <p className="text-gray-400 leading-relaxed">{quest.description}</p>
      </header>

      <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 space-y-6">
        <div className="space-y-2">
          <h3 className="text-xs font-black text-cyan-400 uppercase tracking-widest flex items-center gap-2">
            <AlertCircle size={14} />
            Mission Objective
          </h3>
          <div className="bg-black/50 border border-gray-800 p-4 rounded-lg font-mono text-sm text-gray-300">
            {quest.task}
          </div>
        </div>

        {!result ? (
          <div className="space-y-4">
            <h3 className="text-xs font-black text-white uppercase tracking-widest">Your Submission</h3>
            <textarea 
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder="Enter your solution here..."
              className="w-full h-48 bg-black border border-gray-800 rounded-lg p-4 text-white focus:border-cyan-500 outline-none transition-colors font-mono text-sm"
            />
            <button 
              onClick={handleSubmit}
              disabled={isSubmitting || !submission}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-black py-4 rounded-lg uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Timer className="animate-spin" /> : <CheckCircle2 size={20} />}
              {isSubmitting ? "AI Evaluating..." : "Submit Mission"}
            </button>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center gap-6 p-6 bg-cyan-500/10 border border-cyan-500/20 rounded-xl">
              <div className="text-center">
                <div className="text-[10px] uppercase text-cyan-400 font-mono">Score</div>
                <div className="text-4xl font-black text-white">{result.score}</div>
              </div>
              <div className="flex-1">
                <div className="text-[10px] uppercase text-cyan-400 font-mono mb-1">AI Judge Feedback</div>
                <p className="text-sm text-gray-300 italic">"{result.feedback}"</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/')}
              className="w-full bg-gray-800 hover:bg-gray-700 text-white font-black py-4 rounded-lg uppercase tracking-widest transition-all"
            >
              Return to HUD
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

const Leaderboard = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('xp', 'desc'), limit(10));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(d => d.data() as UserProfile));
    });
    return unsub;
  }, []);

  return (
    <div className="space-y-8 pb-24">
      <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center gap-3">
        <Trophy className="text-yellow-500" size={32} />
        Global Hall of Fame
      </h1>

      <div className="bg-gray-900/50 border border-gray-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-black/50 border-bottom border-gray-800">
            <tr>
              <th className="p-4 text-[10px] uppercase font-mono text-gray-500">Rank</th>
              <th className="p-4 text-[10px] uppercase font-mono text-gray-500">Player</th>
              <th className="p-4 text-[10px] uppercase font-mono text-gray-500">Tier</th>
              <th className="p-4 text-[10px] uppercase font-mono text-gray-500 text-right">XP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {users.map((user, i) => (
              <tr key={user.uid} className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-mono text-gray-400">#{i + 1}</td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-800 overflow-hidden border border-gray-700">
                      {user.photoURL && <img src={user.photoURL} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <span className="font-bold text-white">{user.displayName}</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded uppercase",
                    user.tier === 'Elite' ? "bg-red-500/20 text-red-400" :
                    user.tier === 'Gold' ? "bg-yellow-500/20 text-yellow-400" :
                    "bg-gray-500/20 text-gray-400"
                  )}>
                    {user.tier}
                  </span>
                </td>
                <td className="p-4 text-right font-mono text-cyan-400 font-bold">{user.xp.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userRef = doc(db, 'users', u.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const newProfile: UserProfile = {
            uid: u.uid,
            displayName: u.displayName || 'Anonymous Player',
            photoURL: u.photoURL || '',
            avatar: { type: 'engineer', color: '#06b6d4' },
            xp: 0,
            tier: 'Bronze',
            skills: { coding: 0, design: 0, communication: 0, business: 0 },
            inventory: []
          };
          await setDoc(userRef, newProfile);
          setProfile(newProfile);
        } else {
          setProfile(snap.data() as UserProfile);
          // Listen for profile updates
          onSnapshot(userRef, (s) => setProfile(s.data() as UserProfile));
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Gamepad2 className="text-cyan-500 animate-bounce" size={48} />
          <div className="text-cyan-500 font-mono text-sm animate-pulse uppercase tracking-widest">Initializing SkillQuest...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center space-y-12">
        <div className="space-y-4">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-block p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-3xl mb-4"
          >
            <Gamepad2 size={64} className="text-cyan-500" />
          </motion.div>
          <h1 className="text-6xl font-black uppercase tracking-tighter italic">SkillQuest</h1>
          <p className="text-gray-400 max-w-md mx-auto text-lg">
            Don't tell your skill — <span className="text-white font-bold">play it.</span> The world's first game-based skill marketplace.
          </p>
        </div>

        <button 
          onClick={signInWithGoogle}
          className="group relative bg-white text-black font-black px-12 py-5 rounded-full uppercase tracking-widest text-xl hover:bg-cyan-400 transition-all active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.2)]"
        >
          Start New Game
          <div className="absolute -inset-1 bg-cyan-500 rounded-full blur opacity-0 group-hover:opacity-30 transition-opacity" />
        </button>

        <div className="grid grid-cols-3 gap-8 pt-12 border-t border-gray-900 w-full max-w-2xl">
          <div className="space-y-1">
            <div className="text-2xl font-bold">10k+</div>
            <div className="text-[10px] uppercase text-gray-500 font-mono">Active Players</div>
          </div>
          <div className="space-y-1">
            <div className="text-2xl font-bold">500+</div>
            <div className="text-[10px] uppercase text-gray-500 font-mono">Skill Quests</div>
          </div>
          <div className="space-y-1">
            <div className="text-2xl font-bold">50+</div>
            <div className="text-[10px] uppercase text-gray-500 font-mono">Top Companies</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-black text-white font-sans selection:bg-cyan-500/30">
        {/* Top Bar */}
        <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-gray-800 px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-cyan-500 p-1.5 rounded-lg">
              <Gamepad2 size={20} className="text-black" />
            </div>
            <span className="font-black uppercase tracking-tighter text-xl italic">SkillQuest</span>
          </Link>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-bold text-white">{profile?.displayName}</span>
              <span className="text-[10px] text-cyan-400 font-mono uppercase">{profile?.tier} Tier</span>
            </div>
            <button 
              onClick={logout}
              className="p-2 text-gray-500 hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-6">
          <Routes>
            <Route path="/" element={profile ? <Dashboard profile={profile} /> : null} />
            <Route path="/quests/:id" element={<QuestDetail user={user} />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/battles" element={<div className="p-12 text-center text-gray-500">Battle Arena coming soon in the next patch!</div>} />
            <Route path="/profile" element={<div className="p-12 text-center text-gray-500">Player Stats coming soon!</div>} />
          </Routes>
        </main>

        {/* Bottom Navigation HUD */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-xl border-t border-gray-800 px-6 py-2">
          <div className="max-w-md mx-auto flex justify-between items-center">
            <NavItem to="/" icon={Zap} label="HUD" active={window.location.pathname === '/'} />
            <NavItem to="/leaderboard" icon={Trophy} label="Ranks" active={window.location.pathname === '/leaderboard'} />
            <div className="relative -top-6">
              <Link to="/battles" className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.5)] border-4 border-black hover:scale-110 transition-transform active:scale-95">
                <Sword size={24} className="text-white" />
              </Link>
            </div>
            <NavItem to="/profile" icon={UserIcon} label="Stats" active={window.location.pathname === '/profile'} />
            <NavItem to="/inventory" icon={Shield} label="Items" active={window.location.pathname === '/inventory'} />
          </div>
        </nav>
      </div>
    </Router>
  );
}
