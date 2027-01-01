import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  HelpCircle,
  Keyboard,
  RotateCcw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { ChartRenderer } from '../charts/ChartRenderer';
import type {
  ActivityLogItem,
  ChartModel,
  DatasetModel,
  ProjectModel,
  UserProfile,
  UserSettings,
} from '../types';

/* ─── AUTH SCREEN ─────────────────────────────────────────────────────────── */

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string, role: string) => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLogin,
  onRegister,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('demo@prismchart.io');
  const [password, setPassword] = useState('Demo1234!');
  const [role, setRole] = useState('Data Analyst');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister(name, email, password, role);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090d16] p-6 text-slate-100">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl md:grid-cols-2">
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600 p-8 text-white">
          <div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur">
              <BarChart3 className="h-4 w-4" />
              PrismChart Studio
            </div>
            <h1 className="mt-6 text-3xl font-extrabold leading-tight">
              Commercial-Grade BI, Analytics &amp; Charting
            </h1>
            <p className="mt-3 text-sm text-indigo-100">
              46+ chart types across Apache ECharts, Chart.js &amp; Plotly.js, spreadsheet data cleaning, statistical regression, AI assistant, and multi-page dashboards.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/30 p-4 text-xs">
            <p className="font-bold">Instant Demo Account</p>
            <p className="mt-1 font-mono text-indigo-100">
              demo@prismchart.io / Demo1234!
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-8">
          <div className="flex gap-2 rounded-xl bg-slate-800 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 ${
                mode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg py-2 ${
                mode === 'register' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  Role
                </label>
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-glow hover:bg-indigo-500 disabled:opacity-50"
          >
            {loading
              ? 'Authenticating...'
              : mode === 'login'
                ? 'Sign In to Workspace'
                : 'Register & Initialize Workspace'}
          </button>
        </form>
      </div>
    </div>
  );
};

/* ─── FAVORITES PAGE ──────────────────────────────────────────────────────── */

export const FavoritesPage: React.FC<{
  charts: ChartModel[];
  datasets: DatasetModel[];
  isDark: boolean;
  onOpenChart: (chart: ChartModel) => void;
  onToggleFavorite: (chart: ChartModel) => Promise<void>;
}> = ({ charts, datasets, isDark, onOpenChart, onToggleFavorite }) => {
  const favorites = charts.filter((c) => c.isFavorite);
  return (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
        Favorite Charts ({favorites.length})
      </h2>
      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No favorite charts yet. Star any chart in the Studio to collect it here.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {favorites.map((ch) => {
            const ds = datasets.find((d) => d.id === ch.datasetId) ?? datasets[0];
            return (
              <div
                key={ch.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                {ds && (
                  <ChartRenderer
                    chartType={ch.chartType}
                    title=""
                    subtitle=""
                    config={{ ...ch.config, legendPosition: 'none', enableZoom: false }}
                    columns={ds.columns}
                    rows={ds.rows}
                    isDark={isDark}
                    height={200}
                  />
                )}
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold">{ch.title}</p>
                    <p className="text-xs text-slate-500">{ch.category}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => void onToggleFavorite(ch)}
                      className="rounded-lg border border-amber-500/40 p-2 text-amber-400"
                    >
                      <Star className="h-4 w-4 fill-amber-400" />
                    </button>
                    <button
                      onClick={() => onOpenChart(ch)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ─── RECENT ACTIVITY PAGE ────────────────────────────────────────────────── */

export const RecentActivityPage: React.FC<{
  activities: ActivityLogItem[];
}> = ({ activities }) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <Activity className="h-5 w-5 text-indigo-500" />
        Recent Workspace Activity
      </h2>
      <div className="space-y-2.5">
        {activities.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div>
              <span className="mr-2 rounded bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-indigo-500">
                {item.entityType}
              </span>
              <span className="font-medium">{item.summary}</span>
            </div>
            <span className="text-slate-400">
              {new Date(item.createdAt).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── SETTINGS PAGE ───────────────────────────────────────────────────────── */

export const SettingsPage: React.FC<{
  user: UserProfile;
  settings: UserSettings;
  deletedProjects: ProjectModel[];
  onSaveProfile: (name: string, role: string) => Promise<void>;
  onSaveSettings: (next: UserSettings) => Promise<void>;
  onRestoreProject: (id: string) => Promise<void>;
  onPurgeProject: (id: string) => Promise<void>;
}> = ({
  user,
  settings,
  deletedProjects,
  onSaveProfile,
  onSaveSettings,
  onRestoreProject,
  onPurgeProject,
}) => {
  const [profileName, setProfileName] = useState(user.name);
  const [profileRole, setProfileRole] = useState(user.role);
  const [draftSettings, setDraftSettings] = useState<UserSettings>(settings);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        {/* Profile & Account */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <ShieldCheck className="h-5 w-5 text-indigo-500" />
            User Profile &amp; Account Settings
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-semibold">Display Name</label>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Job Title / Role</label>
              <input
                value={profileRole}
                onChange={(e) => setProfileRole(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Email (Account ID)</label>
              <input
                disabled
                value={user.email}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm opacity-75 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <button
            onClick={() => void onSaveProfile(profileName, profileRole)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Save className="h-3.5 w-3.5" /> Update Profile
          </button>
        </div>

        {/* Application, Theme, Language & Chart Defaults */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold">
            Application, Theme, Language &amp; Default Chart Preferences
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-semibold">Theme Mode</label>
              <select
                value={draftSettings.theme}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    theme: e.target.value as 'light' | 'dark',
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="dark">Dark Mode (Pro)</option>
                <option value="light">Light Mode</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Language</label>
              <select
                value={draftSettings.language}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    language: e.target.value as UserSettings['language'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="en">English (US)</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Default Font</label>
              <select
                value={draftSettings.defaultChartSettings.fontFamily}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    defaultChartSettings: {
                      ...draftSettings.defaultChartSettings,
                      fontFamily: e.target.value as UserSettings['defaultChartSettings']['fontFamily'],
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Inter">Inter</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
                <option value="Georgia">Georgia</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">
                Missing Value Strategy
              </label>
              <select
                value={draftSettings.dataPreferences.missingValueStrategy}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    dataPreferences: {
                      ...draftSettings.dataPreferences,
                      missingValueStrategy: e.target.value as UserSettings['dataPreferences']['missingValueStrategy'],
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="mean">Fill with Mean</option>
                <option value="median">Fill with Median</option>
                <option value="zero">Fill with 0</option>
                <option value="drop">Drop Incomplete Rows</option>
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draftSettings.autoSave}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, autoSave: e.target.checked })
                }
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Enable automatic saving in Chart Studio</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draftSettings.notifications.chartUpdates}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    notifications: {
                      ...draftSettings.notifications,
                      chartUpdates: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Notify on chart &amp; dashboard saves</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draftSettings.notifications.aiInsights}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    notifications: {
                      ...draftSettings.notifications,
                      aiInsights: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Notify when AI detects statistical anomalies</span>
            </label>
          </div>

          <button
            onClick={() => void onSaveSettings(draftSettings)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Save className="h-3.5 w-3.5" /> Save Preferences
          </button>
        </div>
      </div>

      {/* Recently Deleted Projects */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <Trash2 className="h-5 w-5 text-rose-500" />
            Recently Deleted Projects ({deletedProjects.length})
          </h3>
          <div className="mt-3 space-y-2.5 text-xs">
            {deletedProjects.length === 0 ? (
              <p className="text-slate-500">Trash is empty.</p>
            ) : (
              deletedProjects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className="text-slate-400">
                      Deleted{' '}
                      {p.deletedAt
                        ? new Date(p.deletedAt).toLocaleDateString()
                        : ''}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => void onRestoreProject(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                    <button
                      onClick={() => void onPurgeProject(p.id)}
                      className="rounded-lg border border-rose-500/40 px-2.5 py-1.5 font-semibold text-rose-500"
                    >
                      Purge
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── HELP & SUPPORT PAGE ─────────────────────────────────────────────────── */

export const HelpSupportPage: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="flex items-center gap-2 text-base font-bold">
          <Keyboard className="h-5 w-5 text-indigo-500" />
          Keyboard Shortcuts
        </h3>
        <div className="mt-4 space-y-2 text-xs">
          {[
            ['Ctrl / Cmd + Z', 'Undo last chart customization'],
            ['Ctrl / Cmd + Y', 'Redo chart customization'],
            ['Ctrl / Cmd + S', 'Save active chart to database'],
            ['Esc', 'Exit full-screen chart preview'],
            ['Enter', 'Submit AI prompt or login form'],
          ].map(([k, desc]) => (
            <div
              key={k}
              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
            >
              <kbd className="rounded bg-slate-200 px-2 py-0.5 font-mono font-bold dark:bg-slate-700">
                {k}
              </kbd>
              <span className="text-slate-600 dark:text-slate-300">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="flex items-center gap-2 text-base font-bold">
          <BookOpen className="h-5 w-5 text-cyan-500" />
          AI API &amp; Database Configuration Guide
        </h3>
        <div className="mt-3 space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p>
            <strong>Database:</strong> Runs out-of-the-box with embedded SQLite (
            <code>server/data/prismchart.sqlite</code>). To use PostgreSQL, set{' '}
            <code>DATABASE_URL</code> in <code>.env</code> and run{' '}
            <code>docker compose up -d</code>.
          </p>
          <p>
            <strong>AI Assistant:</strong> Works immediately via the built-in NLP &amp; Z-score outlier detector. Add <code>GEMINI_API_KEY</code> or <code>OPENAI_API_KEY</code> in <code>.env</code> to enable cloud LLM synthesis.
          </p>
          <div className="flex items-center gap-2 rounded-xl bg-indigo-500/10 p-3 text-indigo-400">
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>
              All 46 chart types render live using Apache ECharts, Chart.js, and Plotly.js.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
