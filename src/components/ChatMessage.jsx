import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Cpu,
  User,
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

function IntermediateStepsPanel({ steps = [], isStreaming = false }) {
  const [expanded, setExpanded] = useState(false);
  if (!isStreaming && steps.length === 0) return null;

  const showOpen = isStreaming || expanded;
  const activeStep = steps.find((s) => s.status === 'running') || steps[steps.length - 1];

  return (
    <div className="mb-2 w-full rounded-xl bg-[#0B0C10]/90 border border-[#232736] overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => !isStreaming && setExpanded((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors',
          !isStreaming && 'hover:bg-[#161926] cursor-pointer'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <Loader2 className="w-3.5 h-3.5 text-[#00E5FF] animate-spin shrink-0" />
          ) : (
            <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <span className="font-mono text-[11px] font-semibold text-slate-200 truncate">
            {isStreaming
              ? activeStep?.label || 'Executing Pit Wall telemetry pipeline...'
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

export default function ChatMessage({ message, userAvatar, animationDelay = 0 }) {
  const isUser = message.role === 'user';
  const hasSteps =
    !isUser && (message.isStreaming || (Array.isArray(message.steps) && message.steps.length > 0));
  const visualType = message.visual_data?.type;
  const visualRows = Array.isArray(message.visual_data?.data) ? message.visual_data.data : [];
  const tableData = visualType === 'table' ? visualRows : [];
  const tableColumns = tableData.length > 0 ? Object.keys(tableData[0]) : [];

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

        {/* Structured Telemetry Table */}
        {tableData.length > 0 && (
          <div className="mt-2 w-full max-w-[340px] sm:max-w-full overflow-x-auto bg-[#12141D] border border-[#232736] rounded-xl p-3">
            {message.visual_data.title && (
              <h4 className="text-xs font-heading font-bold italic text-slate-300 uppercase tracking-wider mb-2">
                {message.visual_data.title}
              </h4>
            )}
            <table className="w-full text-left text-xs font-mono tabular-nums">
              {tableColumns.length > 0 && (
                <thead>
                  <tr className="border-b border-[#232736] text-slate-400 uppercase text-[10px] tracking-wider">
                    {tableColumns.map((col) => (
                      <th key={col} className="pb-1.5 pr-4 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-[#1E2231]">
                {tableData.map((row, i) => (
                  <tr key={i} className="hover:bg-white/[0.03] transition-colors">
                    {tableColumns.map((col, j) => (
                      <td key={j} className="py-2 pr-4 text-slate-200">
                        {String(row[col] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

        {/* Data Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {message.citations.map((cite, i) => (
              <span
                key={i}
                className="text-[10px] font-mono text-slate-400 bg-[#12141D] px-2 py-0.5 rounded border border-[#232736]"
              >
                {cite}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
