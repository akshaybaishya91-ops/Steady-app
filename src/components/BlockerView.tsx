import React, { useMemo, useState } from 'react';
import { Check, Copy, Lock, Plus, Search, Shield, ShieldCheck, Trash2, Unlock } from 'lucide-react';
import { ContentShields, DistractionApp } from '../types';

interface BlockerViewProps {
  apps: DistractionApp[];
  shields: ContentShields;
  isFocusRunning: boolean;
  onUpdateShields: (patch: Partial<ContentShields>) => void;
  onAddApp: (app: Omit<DistractionApp, 'id' | 'usedMinutesToday' | 'urgesResistedToday'>) => void;
  onUpdateApp: (id: string, patch: Partial<DistractionApp>) => void;
  onDeleteApp: (id: string) => void;
  onOpenFrictionGate: (app: DistractionApp) => void;
}

const CATEGORIES: ('All' | DistractionApp['category'])[] = [
  'All',
  'Social',
  'Video',
  'Adult',
  'News',
  'Gaming',
  'Other',
];
const BUDGET_PRESETS = [0, 10, 15, 20, 30, 45, 60];

type EnforcementTab = 'ublock' | 'hosts' | 'dns';

export const BlockerView: React.FC<BlockerViewProps> = ({
  apps,
  shields,
  isFocusRunning,
  onUpdateShields,
  onAddApp,
  onUpdateApp,
  onDeleteApp,
  onOpenFrictionGate,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | DistractionApp['category']>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newCategory, setNewCategory] = useState<DistractionApp['category']>('Social');
  const [newLimit, setNewLimit] = useState(0);
  const [newFriction, setNewFriction] = useState(15);

  const [enforcementTab, setEnforcementTab] = useState<EnforcementTab>('ublock');
  const [copiedCode, setCopiedCode] = useState(false);

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const matchesCat = categoryFilter === 'All' || app.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q || app.name.toLowerCase().includes(q) || app.domain.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [apps, categoryFilter, search]);

  const totalResisted = apps.reduce((sum, a) => sum + a.urgesResistedToday, 0);
  const strictBlockedApps = apps.filter(
    (a) => a.permanentBlock || a.dailyLimitMinutes === 0 || (isFocusRunning && a.strictDuringFocus)
  );

  const ublockSnippet = useMemo(() => {
    const lines: string[] = ['! Steady Student Anti-Distraction Filter List'];
    if (shields.blockYouTubeShorts) {
      lines.push(
        '! Block YouTube Shorts everywhere',
        '||youtube.com/shorts^$document',
        'youtube.com##ytd-rich-shelf-renderer[is-shorts]',
        'youtube.com##ytd-reel-shelf-renderer',
        'youtube.com##a[title="Shorts"]',
        'm.youtube.com##ytm-reel-shelf-renderer'
      );
    }
    const blocked = apps.filter(
      (a) =>
        (a.dailyLimitMinutes === 0 || a.permanentBlock) &&
        !a.domain.includes('/') &&
        a.domain !== 'adult-content-shield'
    );
    if (blocked.length > 0) {
      lines.push('! Permanently Blocked Distracting Sites');
      blocked.forEach((a) => {
        lines.push(`||${a.domain}^$document`);
      });
    }
    return lines.join('\n');
  }, [apps, shields.blockYouTubeShorts]);

  const hostsSnippet = useMemo(() => {
    const hostEntries = new Set<string>();
    if (shields.blockSocialMedia) {
      [
        'instagram.com',
        'www.instagram.com',
        'l.instagram.com',
        'facebook.com',
        'www.facebook.com',
        'm.facebook.com',
        'fb.com',
        'tiktok.com',
        'www.tiktok.com',
      ].forEach((d) => hostEntries.add(`127.0.0.1 ${d}`));
    }

    apps
      .filter(
        (a) =>
          (a.dailyLimitMinutes === 0 || a.permanentBlock || a.strictDuringFocus) &&
          !a.domain.includes('/') &&
          a.domain !== 'adult-content-shield'
      )
      .forEach((a) => {
        hostEntries.add(`127.0.0.1 ${a.domain}`);
        hostEntries.add(`127.0.0.1 www.${a.domain}`);
      });

    return hostEntries.size > 0
      ? `# Steady Student Blocker — Paste into /etc/hosts (Mac/Linux) or C:\\Windows\\System32\\drivers\\etc\\hosts\n${Array.from(hostEntries).join('\n')}`
      : '# Mark any site as Blocked (0m) to generate system hosts rules.';
  }, [apps, shields.blockSocialMedia]);

  const dnsSnippet = `# 100% Free Network-Wide Adult Content & Malware Block (Cloudflare for Families)
Primary DNS (IPv4):   1.1.1.3
Secondary DNS (IPv4): 1.0.0.3

# Alternative Free Adult Filter DNS (CleanBrowsing)
Primary DNS (IPv4):   185.228.168.10
Secondary DNS (IPv4): 185.228.169.11

# Private DNS (Android 9+ Settings -> Network & Internet -> Private DNS)
family.cloudflare-dns.com`;

  const activeSnippet =
    enforcementTab === 'ublock'
      ? ublockSnippet
      : enforcementTab === 'hosts'
        ? hostsSnippet
        : dnsSnippet;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCreateApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const cleanDomain =
      newDomain.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '') ||
      `${newName.trim().toLowerCase().replace(/\s+/g, '')}.com`;

    onAddApp({
      name: newName.trim(),
      domain: cleanDomain,
      category: newCategory,
      dailyLimitMinutes: newLimit,
      strictDuringFocus: true,
      frictionSeconds: newFriction,
      permanentBlock: newLimit === 0,
    });
    setNewName('');
    setNewDomain('');
    setNewLimit(0);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3 rounded-xl">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Apps & sites monitored</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50">
            {apps.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Urges resisted today</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 dark:text-emerald-400">
            {totalResisted}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Permanently / strictly blocked</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50">
            {strictBlockedApps.length}
          </p>
        </div>
      </div>

      {/* Content & Site Shields */}
      <section className="border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Strict Content & Distraction Shields
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lock out short-form feeds, social networks, and adult content with zero timed passes
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onUpdateShields({ blockYouTubeShorts: !shields.blockYouTubeShorts })}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
              shields.blockYouTubeShorts
                ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              YouTube Shorts Block
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {shields.blockYouTubeShorts ? 'Active · Shorts URLs & shelves blocked' : 'Paused'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateShields({ blockSocialMedia: !shields.blockSocialMedia })}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
              shields.blockSocialMedia
                ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Instagram & Facebook Lock
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {shields.blockSocialMedia ? 'Active · 0m permanent block' : 'Paused'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateShields({ blockAdultContent: !shields.blockAdultContent })}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
              shields.blockAdultContent
                ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Adult & NSFW Shield
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {shields.blockAdultContent ? 'Active · Locked with Family DNS' : 'Paused'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateShields({ blockDistractingSites: !shields.blockDistractingSites })}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
              shields.blockDistractingSites
                ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Distracting Sites Guard
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {shields.blockDistractingSites ? 'Active · Auto-exports to filter pack' : 'Paused'}
            </span>
          </button>
        </div>
      </section>

      {/* Filter & Add Toolbar */}
      <div className="border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search app or domain..."
                className="h-10 w-60 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Site to Block
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateApp}
            className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:grid-cols-6"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Site or app name (e.g. Twitch)"
              required
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
            />
            <input
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="Domain (e.g. twitch.tv)"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as DistractionApp['category'])}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Social">Social</option>
              <option value="Video">Video</option>
              <option value="Adult">Adult</option>
              <option value="News">News</option>
              <option value="Gaming">Gaming</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={newLimit}
              onChange={(e) => setNewLimit(Number(e.target.value))}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {BUDGET_PRESETS.map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? 'Blocked (0m)' : `${m}m / day`}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <select
                value={newFriction}
                onChange={(e) => setNewFriction(Number(e.target.value))}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                title="Mindful pause seconds"
              >
                <option value={5}>5s pause</option>
                <option value={10}>10s pause</option>
                <option value={15}>15s pause</option>
                <option value={20}>20s pause</option>
              </select>
              <button
                type="submit"
                className="h-10 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                Add
              </button>
            </div>
          </form>
        )}

        {/* Table of App Budgets */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">App / Site</th>
                <th className="py-3 px-3">Daily Budget</th>
                <th className="py-3 px-3">Used Today</th>
                <th className="py-3 px-3 text-right">Resisted</th>
                <th className="py-3 px-3">Enforcement</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No distraction rules match your current filter.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => {
                  const pct =
                    app.dailyLimitMinutes === 0
                      ? 100
                      : Math.min(100, Math.round((app.usedMinutesToday / app.dailyLimitMinutes) * 100));
                  const isExhausted =
                    Boolean(app.permanentBlock) ||
                    app.dailyLimitMinutes === 0 ||
                    app.usedMinutesToday >= app.dailyLimitMinutes;
                  const isApproaching = !isExhausted && pct >= 70;

                  return (
                    <tr
                      key={app.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{app.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {app.domain} · {app.category} · {app.frictionSeconds}s pause
                        </p>
                      </td>

                      <td className="py-3.5 px-3">
                        <select
                          aria-label={`Daily budget for ${app.name}`}
                          value={app.dailyLimitMinutes}
                          disabled={Boolean(app.permanentBlock)}
                          onChange={(e) =>
                            onUpdateApp(app.id, { dailyLimitMinutes: Number(e.target.value) })
                          }
                          className="h-9 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {BUDGET_PRESETS.map((m) => (
                            <option key={m} value={m}>
                              {m === 0 ? 'Blocked (0m)' : `${m} min/day`}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-slate-700 dark:text-slate-300">
                              {app.usedMinutesToday}m / {app.dailyLimitMinutes}m
                            </span>
                            <span
                              className={`text-[11px] font-medium ${
                                isExhausted
                                  ? 'text-red-600 dark:text-red-400'
                                  : isApproaching
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {app.permanentBlock
                                ? 'Permanent'
                                : app.dailyLimitMinutes === 0
                                  ? 'Blocked'
                                  : isExhausted
                                    ? 'Limit hit'
                                    : 'Open'}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full transition-all ${
                                isExhausted
                                  ? 'bg-red-600 dark:bg-red-500'
                                  : isApproaching
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-600 dark:bg-emerald-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                        {app.urgesResistedToday}
                      </td>

                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateApp(app.id, {
                              permanentBlock: !app.permanentBlock,
                              dailyLimitMinutes: !app.permanentBlock ? 0 : app.dailyLimitMinutes,
                            })
                          }
                          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            app.permanentBlock
                              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                          }`}
                        >
                          {app.permanentBlock ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            <Unlock className="h-3 w-3" />
                          )}
                          {app.permanentBlock ? 'Permanent Block' : 'Timed Budget'}
                        </button>
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenFrictionGate(app)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <Shield className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                            Check Pause
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteApp(app.id)}
                            aria-label={`Remove ${app.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Browser & Device Enforcement Pack */}
      <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Browser & Device Enforcement Pack (100% Free)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Apply these live filter rules to block YouTube Shorts, Instagram, Facebook, distracting sites, and adult content across your entire browser and OS.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedCode ? 'Copied' : 'Copy Rules'}
          </button>
        </div>

        <div className="mt-4 inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setEnforcementTab('ublock')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              enforcementTab === 'ublock'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            uBlock / Brave Filters (Shorts & Social)
          </button>
          <button
            type="button"
            onClick={() => setEnforcementTab('hosts')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              enforcementTab === 'hosts'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            System Hosts File
          </button>
          <button
            type="button"
            onClick={() => setEnforcementTab('dns')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              enforcementTab === 'dns'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Adult Content DNS Lock (1.1.1.3)
          </button>
        </div>

        <pre className="mt-3 max-h-52 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          {activeSnippet}
        </pre>
      </section>
    </div>
  );
};
