import { useState, useEffect, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Cpu,
  User,
  Search,
  ArrowUpDown,
  Download,
  FileText,
  Volume2,
  Square,
  Gauge,
  Radio,
  ArrowUpRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../lib/utils';
import { DriverPortrait } from './F1MediaComponents';

const CHART_COLORS = ['#E10600', '#00E5FF', '#FF8000', '#22C55E', '#A855F7', '#3B82F6', '#F59E0B'];

function Avatar({ isUser, userAvatar }) {
  if (isUser) {
    if (userAvatar?.type === 'custom' && userAvatar.src) {
      return (
        <img
          src={userAvatar.src}
          alt="User avatar"
          className="w-8 h-8 rounded-lg object-cover border border-[#E10600]/70 shadow-md shrink-0"
        />
      );
    }
    if (userAvatar?.type === 'driver' && userAvatar.code) {
      return (
        <DriverPortrait
          code={userAvatar.code}
          team={userAvatar.team}
          number={userAvatar.number}
          year={2025}
          size="sm"
          className="border-[#E10600]/60"
        />
      );
    }
    return (
      <div
        className="w-8 h-8 rounded-lg bg-[#191D2B] border border-[#2A3044] flex items-center justify-center text-white shrink-0"
        style={
          userAvatar?.color
            ? { borderColor: `${userAvatar.color}88`, backgroundColor: `${userAvatar.color}20` }
            : undefined
        }
      >
        <User className="w-4 h-4 text-slate-200" />
      </div>
    );
  }

  return (
    <div className="w-8 h-8 rounded-lg bg-[#121624] border border-[#00E5FF]/35 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(0,229,255,0.12)]">
      <Cpu className="w-4 h-4 text-[#00E5FF]" />
    </div>
  );
}

function MiniGantryLights({ verified }) {
  const [lit, setLit] = useState(1);

  useEffect(() => {
    if (verified) return undefined;
    const t = setInterval(() => setLit((p) => (p >= 5 ? 1 : p + 1)), 280);
    return () => clearInterval(t);
  }, [verified]);

  return (
    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = verified || lit >= n;
        return (
          <span
            key={n}
            className="w-1.5 h-1.5 rounded-full transition-all duration-200"
            style={{
              backgroundColor: verified ? '#22C55E' : on ? '#E10600' : '#262B3D',
              boxShadow: verified
                ? '0 0 6px rgba(34,197,94,0.85)'
                : on
                  ? '0 0 6px rgba(225,6,0,0.75)'
                  : 'none',
            }}
          />
        );
      })}
    </div>
  );
}

function IntermediateStepsPanel({ steps = [], isStreaming = false }) {
  const [expanded, setExpanded] = useState(false);
  if (!isStreaming && steps.length === 0) return null;

  const isVerified = !isStreaming && steps.length > 0;
  const showOpen = isStreaming || expanded;
  const activeStep = steps.find((s) => s.status === 'running') || steps[steps.length - 1];

  return (
    <div
      className={cn(
        'mb-2 w-full rounded-xl bg-[#0B0C10]/90 border overflow-hidden text-xs transition-colors duration-300',
        isVerified ? 'border-emerald-500/40' : 'border-[#232736]'
      )}
    >
      <button
        type="button"
        onClick={() => !isStreaming && setExpanded((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors',
          !isStreaming && 'hover:bg-[#161926] cursor-pointer'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MiniGantryLights verified={isVerified} />
          <span
            className={cn(
              'font-mono text-[11px] font-semibold truncate',
              isVerified ? 'text-emerald-400' : 'text-slate-200'
            )}
          >
            {isStreaming
              ? activeStep?.label || 'Executing Velocity telemetry pipeline...'
              : `${steps.length} telemetry step${steps.length === 1 ? '' : 's'} verified`}
          </span>
        </div>
        {!isStreaming && (
          <span className="text-slate-400 shrink-0">
            {showOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        )}
      </button>

      {showOpen && steps.length > 0 && (
        <div className="px-3 pb-2.5 pt-1.5 border-t border-[#1E2231] space-y-1.5">
          {steps.map((step) => (
            <div key={step.id} className="flex items-start gap-2 text-[11px] leading-snug">
              <div className="mt-0.5 shrink-0">
                {step.status === 'running' ? (
                  <Loader2 className="w-3 h-3 text-[#00E5FF] animate-spin" />
                ) : step.status === 'error' ? (
                  <AlertCircle className="w-3 h-3 text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#141724] text-slate-300 border border-[#262B3D]">
                    {step.node}
                  </span>
                  <span
                    className={cn(
                      step.status === 'running' ? 'text-white font-medium' : 'text-slate-300'
                    )}
                  >
                    {step.label}
                  </span>
                </div>
                {step.detail && (
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500 truncate">
                    {step.detail}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TRUSTED_RADIO_MP3_RE = /^https:\/\/(livetiming|media)\.formula1\.com\/[^\s"']+\.mp3$/i;

function sanitizeCsvCell(val) {
  const str = String(val ?? '');
  // Prevent spreadsheet formula injection while preserving signed numbers like -1.245 or +0.312
  const needsFormulaGuard =
    /^[=+\-@]/.test(str) && !/^[+-]?\d+(\.\d+)?([s%]|L)?$/i.test(str.trim());
  const safe = needsFormulaGuard ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadTableCsv(title, columns, rows) {
  if (!columns.length || !rows.length) return;
  const header = columns.map(sanitizeCsvCell).join(',');
  const lines = rows.map((row) => columns.map((c) => sanitizeCsvCell(row[c])).join(','));
  const csvContent = '\uFEFF' + [header, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug = String(title || 'velocity_telemetry')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug || 'velocity_data'}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function exportExecutiveBriefPdf(message, tableColumns, tableData) {
  const win = window.open('', '_blank', 'noopener,noreferrer,width=920,height=780');
  if (!win) return;

  const title = escapeHtml(message.visual_data?.title || 'Velocity Strategy & Telemetry Executive Brief');
  const timestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const formattedBody = escapeHtml(message.text || '')
    .replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^\s*[-*]\s+(.+)$/gm, '<li>$1</li>')
    .replace(/\n\n+/g, '</p><p>');

  let tableHtml = '';
  if (tableColumns.length > 0 && tableData.length > 0) {
    const ths = tableColumns.map((c) => `<th>${escapeHtml(c)}</th>`).join('');
    const trs = tableData
      .map(
        (r) =>
          `<tr>${tableColumns
            .map((c) => `<td>${escapeHtml(r[c] ?? '-')}</td>`)
            .join('')}</tr>`
      )
      .join('');
    tableHtml = `
      <h2>${title}</h2>
      <table>
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    `;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title} — Velocity F1 Intelligence</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 36px; line-height: 1.55; }
    .header { border-bottom: 3px solid #e10600; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #0f172a; }
    .brand span { color: #e10600; }
    .meta { font-size: 11px; color: #64748b; font-family: monospace; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #1e293b; margin-top: 24px; border-left: 3px solid #e10600; padding-left: 8px; }
    h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: #e10600; margin-top: 18px; margin-bottom: 6px; }
    p, li { font-size: 13px; color: #1e293b; }
    ul { padding-left: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11.5px; font-family: monospace; }
    th { background: #0f172a; color: #f8fafc; text-align: left; padding: 7px 9px; text-transform: uppercase; font-size: 10px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 6px 9px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 10.5px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand"><span>F1</span> Velocity Executive Strategy Brief</div>
    <div class="meta">Generated: ${escapeHtml(timestamp)}</div>
  </div>
  <div class="content"><p>${formattedBody}</p></div>
  ${tableHtml}
  <div class="footer">
    <span>Source: FastF1 / OpenF1 Verified Telemetry Pipeline</span>
    <span>Velocity Motorsport Intelligence</span>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

function RadioAudioCell({ url }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const togglePlay = () => {
    if (playing && audioRef.current) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }
    if (!audioRef.current) {
      const audio = new Audio(url);
      audio.onended = () => setPlaying(false);
      audio.onerror = () => setPlaying(false);
      audioRef.current = audio;
    }
    audioRef.current
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  return (
    <button
      type="button"
      onClick={togglePlay}
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase border transition-colors',
        playing
          ? 'bg-[#E10600]/20 text-[#FF4D47] border-[#E10600]/50 font-semibold'
          : 'bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/40 hover:bg-[#00E5FF]/25'
      )}
      title="Play Official F1 Team Radio Transmission"
    >
      {playing ? <Square className="w-2.5 h-2.5" /> : <Volume2 className="w-3 h-3" />}
      <span>{playing ? 'Stop' : 'Play Radio'}</span>
    </button>
  );
}

function InteractiveVisualTable({ title, rows, columns }) {
  const [filterText, setFilterText] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);

  const filteredAndSorted = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    let list = q
      ? rows.filter((r) =>
          columns.some((col) => String(r[col] ?? '').toLowerCase().includes(q))
        )
      : [...rows];

    if (sortCol) {
      list.sort((a, b) => {
        const av = a[sortCol];
        const bv = b[sortCol];
        const an = Number(String(av ?? '').replace(/[^0-9.-]/g, ''));
        const bn = Number(String(bv ?? '').replace(/[^0-9.-]/g, ''));
        const bothNum =
          String(av ?? '').trim() !== '' &&
          String(bv ?? '').trim() !== '' &&
          !Number.isNaN(an) &&
          !Number.isNaN(bn) &&
          /^[-+]?\d*\.?\d+/.test(String(av).trim()) &&
          /^[-+]?\d*\.?\d+/.test(String(bv).trim());
        const cmp = bothNum
          ? an - bn
          : String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, columns, filterText, sortCol, sortAsc]);

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortAsc((p) => !p);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  return (
    <div className="mt-2 w-full max-w-[340px] sm:max-w-full overflow-hidden bg-[#12141D] border border-[#232736] rounded-xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        {title && (
          <h4 className="text-xs font-heading font-bold italic text-slate-200 uppercase tracking-wider">
            {title}
          </h4>
        )}
        <div className="flex items-center gap-1.5 ml-auto">
          {rows.length >= 3 && (
            <div className="relative flex items-center">
              <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter rows..."
                className="bg-[#0B0C10] border border-[#262B3D] rounded-md pl-6 pr-2 py-1 text-[10px] font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#00E5FF]/60 w-28 sm:w-36"
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => downloadTableCsv(title, columns, filteredAndSorted)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0B0C10] hover:bg-[#191D2B] border border-[#262B3D] hover:border-[#00E5FF]/50 text-[10px] font-mono uppercase text-slate-300 hover:text-white transition-colors"
            title="Download table as CSV"
          >
            <Download className="w-3 h-3 text-[#00E5FF]" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto max-h-72 overscroll-contain">
        <table className="w-full text-left text-xs font-mono tabular-nums">
          {columns.length > 0 && (
            <thead className="sticky top-0 bg-[#12141D]">
              <tr className="border-b border-[#232736] text-slate-400 uppercase text-[10px] tracking-wider">
                {columns.map((col) => (
                  <th
                    key={col}
                    onClick={() => handleSort(col)}
                    className="pb-1.5 pr-4 font-semibold cursor-pointer hover:text-white select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {col}
                      <ArrowUpDown
                        className={cn(
                          'w-2.5 h-2.5',
                          sortCol === col ? 'text-[#00E5FF]' : 'text-slate-600'
                        )}
                      />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-[#1E2231]">
            {filteredAndSorted.map((row, i) => (
              <tr key={i} className="hover:bg-white/[0.03] transition-colors">
                {columns.map((col, j) => {
                  const cellStr = String(row[col] ?? '-').trim();
                  const isRadioMp3 = TRUSTED_RADIO_MP3_RE.test(cellStr);
                  return (
                    <td key={j} className="py-2 pr-4 text-slate-200 whitespace-nowrap">
                      {isRadioMp3 ? <RadioAudioCell url={cellStr} /> : cellStr || '-'}
                    </td>
                  );
                })}
              </tr>
            ))}
            {filteredAndSorted.length === 0 && (
              <tr>
                <td
                  colSpan={Math.max(1, columns.length)}
                  className="py-4 text-center text-[11px] text-slate-500"
                >
                  No matching records
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ChatMessage({
  message,
  userAvatar,
  animationDelay = 0,
  onExecuteAction,
}) {
  const isUser = message.role === 'user';
  const hasSteps =
    !isUser && (message.isStreaming || (Array.isArray(message.steps) && message.steps.length > 0));
  const visualType = message.visual_data?.type;
  const visualRows = Array.isArray(message.visual_data?.data) ? message.visual_data.data : [];
  const tableData = visualType === 'table' ? visualRows : [];
  const tableColumns = tableData.length > 0 ? Object.keys(tableData[0]) : [];
  const actions = Array.isArray(message.actions) ? message.actions : [];
  const canExportBrief =
    !isUser && !message.isStreaming && message.id !== 'welcome' && (tableData.length > 0 || (message.text && message.text.length > 140));

  let chartLabelKey = null;
  let chartValueKey = null;
  if ((visualType === 'bar_chart' || visualType === 'pie_chart') && visualRows.length > 0) {
    const keys = Object.keys(visualRows[0]);
    chartLabelKey = keys.find((k) => isNaN(Number(visualRows[0][k]))) || keys[0];
    chartValueKey =
      keys.find((k) => k !== chartLabelKey && !isNaN(Number(visualRows[0][k]))) ||
      keys[1] ||
      keys[0];
  }
  const normalizedChartData =
    chartLabelKey && chartValueKey
      ? visualRows.map((r) => ({
          ...r,
          [chartLabelKey]: String(r[chartLabelKey] ?? ''),
          [chartValueKey]: Number(r[chartValueKey]) || 0,
        }))
      : [];

  return (
    <div
      className={cn(
        'flex gap-2.5 max-w-[92%] opacity-0 animate-slide-up',
        isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
      )}
      style={{ animationDelay: `${animationDelay}ms` }}
    >
      <div className="pt-0.5">
        <Avatar isUser={isUser} userAvatar={userAvatar} />
      </div>

      <div className={cn('flex flex-col min-w-0', isUser ? 'items-end' : 'items-start')}>
        {hasSteps && (
          <IntermediateStepsPanel
            steps={message.steps || []}
            isStreaming={Boolean(message.isStreaming)}
          />
        )}

        {(isUser || message.text) && (
          <div
            className={cn(
              'px-4 py-3 rounded-xl text-sm leading-relaxed',
              isUser
                ? 'bg-[#E10600] text-white rounded-tr-xs shadow-lg shadow-[#E10600]/15'
                : 'bg-[#12141D] border border-[#232736] text-slate-200 rounded-tl-xs relative'
            )}
          >
            {!isUser && (
              <div className="absolute left-0 top-2.5 bottom-2.5 w-[2px] rounded-full bg-[#00E5FF]/70" />
            )}
            <div
              className={cn(
                !isUser && 'pl-2',
                'prose prose-invert prose-sm max-w-none',
                'prose-p:leading-relaxed prose-pre:bg-[#0B0C10] prose-pre:border prose-pre:border-[#232736]',
                'prose-code:text-[#00E5FF] prose-code:font-mono prose-a:text-[#00E5FF] prose-a:no-underline hover:prose-a:underline',
                'prose-strong:text-white prose-headings:font-heading prose-headings:italic'
              )}
            >
              <ReactMarkdown>{message.text}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* Structured Interactive Telemetry Table */}
        {tableData.length > 0 && (
          <InteractiveVisualTable
            title={message.visual_data?.title}
            rows={tableData}
            columns={tableColumns}
          />
        )}

        {/* Bar / Pie Chart Visual */}
        {(visualType === 'bar_chart' || visualType === 'pie_chart') &&
          normalizedChartData.length > 0 && (
            <div className="mt-2 w-full min-w-[280px] sm:min-w-[400px] bg-[#12141D] border border-[#232736] rounded-xl p-3.5">
              {message.visual_data.title && (
                <h4 className="text-xs font-heading font-bold italic text-slate-300 uppercase tracking-wider mb-2">
                  {message.visual_data.title}
                </h4>
              )}
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {visualType === 'bar_chart' ? (
                    <BarChart
                      data={normalizedChartData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                    >
                      <XAxis
                        dataKey={chartLabelKey}
                        stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      />
                      <YAxis
                        stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D0F17',
                          borderColor: '#262B3D',
                          borderRadius: '8px',
                          color: '#fff',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey={chartValueKey} fill="#E10600" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <PieChart>
                      <Pie
                        data={normalizedChartData}
                        dataKey={chartValueKey}
                        nameKey={chartLabelKey}
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {normalizedChartData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D0F17',
                          borderColor: '#262B3D',
                          borderRadius: '8px',
                          color: '#fff',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}

        {/* Dashboard Deep-Link Action Pills ("Show Me in Telemetry" & "Jump Live Replay") */}
        {actions.length > 0 && onExecuteAction && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {actions.map((act, idx) => {
              const isTel = act.type === 'open_telemetry';
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onExecuteAction(act)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold border transition-all',
                    isTel
                      ? 'bg-[#00E5FF]/12 hover:bg-[#00E5FF]/22 text-[#00E5FF] border-[#00E5FF]/40'
                      : 'bg-[#E10600]/15 hover:bg-[#E10600]/25 text-slate-100 border-[#E10600]/45'
                  )}
                >
                  {isTel ? (
                    <Gauge className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                  ) : (
                    <Radio className="w-3.5 h-3.5 text-[#FF4D47] shrink-0" />
                  )}
                  <span>{act.label}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-80 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Data Citations & Executive PDF Brief Export */}
        {((message.citations && message.citations.length > 0) || canExportBrief) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {message.citations?.map((cite, i) => (
              <span
                key={i}
                className="text-[10px] font-mono text-slate-400 bg-[#12141D] px-2 py-0.5 rounded border border-[#232736]"
              >
                {cite}
              </span>
            ))}
            {canExportBrief && (
              <button
                type="button"
                onClick={() => exportExecutiveBriefPdf(message, tableColumns, tableData)}
                className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-300 hover:text-white bg-[#12141D] hover:bg-[#1A1E2D] px-2 py-0.5 rounded border border-[#262B3D] hover:border-[#00E5FF]/50 transition-colors"
                title="Export Executive Race Debrief (Print / Save as PDF)"
              >
                <FileText className="w-3 h-3 text-[#00E5FF]" />
                <span>Export Brief PDF</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
