import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  GitCompare,
  Terminal,
} from 'lucide-react';
import readmeRaw from '../README.md?raw';
import settingsRaw from '../Settings.json?raw';
import settingsBakRaw from '../Settings.json.bak?raw';
import applyFixRaw from '../apply-fix.ps1?raw';

type FileId = 'README.md' | 'Settings.json' | 'Settings.json.bak' | 'apply-fix.ps1';
type ActiveView = 'files' | 'diff' | 'git';

interface RepoFile {
  id: FileId;
  label: string;
  description: string;
  content: string;
  mimeType: string;
  language: 'markdown' | 'json' | 'powershell';
}

const COMMIT_MESSAGE =
  'Fix: disable PredatorSense TrueHarmony to stop DTS:X Ultra auto-enabling on Predator PHN16-72';

const REPO_NAME = 'predator-phn16-72-dtsx-fix';

const REPO_FILES: RepoFile[] = [
  {
    id: 'README.md',
    label: 'README.md',
    description: 'Root cause, fix, verification, and rollback guide',
    content: readmeRaw,
    mimeType: 'text/markdown;charset=utf-8',
    language: 'markdown',
  },
  {
    id: 'Settings.json',
    label: 'Settings.json',
    description: 'Patched config with TrueHarmony set to false',
    content: settingsRaw,
    mimeType: 'application/json;charset=utf-8',
    language: 'json',
  },
  {
    id: 'Settings.json.bak',
    label: 'Settings.json.bak',
    description: 'Original backup with TrueHarmony set to true',
    content: settingsBakRaw,
    mimeType: 'application/json;charset=utf-8',
    language: 'json',
  },
  {
    id: 'apply-fix.ps1',
    label: 'apply-fix.ps1',
    description: 'Idempotent PowerShell script to re-apply the fix',
    content: applyFixRaw,
    mimeType: 'text/plain;charset=utf-8',
    language: 'powershell',
  },
];

const GIT_COMMANDS = `git init -b main
git add README.md Settings.json Settings.json.bak apply-fix.ps1
git commit -m "${COMMIT_MESSAGE}"
git remote add origin https://github.com/<your-username>/${REPO_NAME}.git
git push -u origin main`;

function formatBytes(text: string): string {
  const bytes = new TextEncoder().encode(text).length;
  return `${bytes.toLocaleString()} B`;
}

function getLineCount(text: string): number {
  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized.endsWith('\n')) {
    return normalized.split('\n').length - 1;
  }
  return normalized.split('\n').length;
}

function renderVisibleWhitespace(line: string): string {
  return line.replace(/\t/g, '→   ').replace(/ /g, '·');
}

function FileIcon({ language }: { language: RepoFile['language'] }) {
  if (language === 'json') {
    return <FileJson className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
  }
  if (language === 'powershell') {
    return <FileCode2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
  }
  return <FileText className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
}

interface DiffLine {
  type: 'context' | 'removed' | 'added';
  oldLineNo: number | null;
  newLineNo: number | null;
  content: string;
}

function computeLineDiff(before: string, after: string): DiffLine[] {
  const beforeLines = before.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const afterLines = after.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const maxLen = Math.max(beforeLines.length, afterLines.length);
  const result: DiffLine[] = [];

  for (let i = 0; i < maxLen; i += 1) {
    const oldLine = beforeLines[i];
    const newLine = afterLines[i];

    if (oldLine === newLine && oldLine !== undefined) {
      result.push({
        type: 'context',
        oldLineNo: i + 1,
        newLineNo: i + 1,
        content: oldLine,
      });
    } else {
      if (oldLine !== undefined) {
        result.push({
          type: 'removed',
          oldLineNo: i + 1,
          newLineNo: null,
          content: oldLine,
        });
      }
      if (newLine !== undefined) {
        result.push({
          type: 'added',
          oldLineNo: null,
          newLineNo: i + 1,
          content: newLine,
        });
      }
    }
  }

  return result;
}

function downloadFile(file: RepoFile) {
  const blob = new Blob([file.content], { type: file.mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.id;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function ReadmeFormattedView() {
  return (
    <article className="px-6 py-7 sm:px-8 space-y-6 text-[15px] leading-relaxed text-slate-700 max-w-3xl">
      <header className="space-y-3 border-b border-slate-200 pb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
          Acer Predator PHN16-72 — Stop DTS:X Ultra Auto-Enabling
        </h2>
        <p>
          Prevents <strong className="font-semibold text-slate-900">PredatorSense</strong>{' '}
          (<code className="font-mono text-[13px] text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">5.0.1463.0</code>) from
          automatically turning <strong className="font-semibold text-slate-900">DTS:X Ultra</strong>{' '}
          (<code className="font-mono text-[13px] text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">1.14.2.0</code>) back ON
          (forcing <code className="font-mono text-[13px] text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">Music</code> /{' '}
          <code className="font-mono text-[13px] text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">APO4-Music</code>) on
          Windows boot, sleep resume, and when opening the PredatorSense UI—without uninstalling DTS:X Ultra or touching Realtek/DTS audio drivers or services.
        </p>
      </header>

      <section className="space-y-2.5">
        <h3 className="text-base font-semibold text-slate-900">Root Cause</h3>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="font-semibold text-slate-900">DTS:X Ultra</strong> itself has no startup task and persists its OFF state as{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">APO4-Off</code> (mode{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">7</code>) under{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
              HKLM\SOFTWARE\DTS\APO\&#123;endpoint-guid&#125;\DtsApoCurrOpMode
            </code>.
          </li>
          <li>
            <strong className="font-semibold text-slate-900">PredatorSense</strong> does not include an{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">Off</code> (
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">7</code>) mode in its{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">DTS_SOUND_MODE</code> enum (
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">0..6, 10</code>). Whenever it applies a Scenario profile
            (e.g., <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">Daily Use</code>,{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">&quot;audioMode&quot;: 0</code> = Music) on boot (
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">\PredatorSenseLauncher</code>), sleep resume, or UI open,
            it pushes <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">SOUND_MODE = 0</code> to{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">DtsApo4Service</code>, re-enabling DTS:X Ultra.
          </li>
          <li>
            That push is gated by <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">&quot;TrueHarmony&quot;</code> in{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
              C:\ProgramData\OEM\PredatorSense\Models\Predator PHN16-72\Settings.json
            </code>.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">The Fix</h3>
        <p>
          Change one line in{' '}
          <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
            C:\ProgramData\OEM\PredatorSense\Models\Predator PHN16-72\Settings.json
          </code>:
        </p>
        <pre className="font-mono text-[13px] bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 overflow-x-auto">
          {'"TrueHarmony":true  →  "TrueHarmony":false'}
        </pre>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="font-semibold text-slate-900">Zero audio-driver changes:</strong>{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">DtsApo4Service</code>,{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">RtkAudioUniversalService</code>,{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">AASSvc</code>, and Realtek/DTS APOs remain untouched and running.
          </li>
          <li>
            <strong className="font-semibold text-slate-900">No PredatorSense side effects:</strong> Fans, Pulsar lighting, operating modes,
            GPU mode, LCD Overdrive, Boot Sound, and Acer PurifiedVoice remain fully functional.
          </li>
          <li>
            <strong className="font-semibold text-slate-900">DTS:X Ultra remains manually usable:</strong> Toggle it ON/OFF inside DTS:X Ultra anytime; once OFF, it stays OFF.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold text-slate-900">Re-Apply After a PredatorSense Update</h3>
        <p>
          A future PredatorSense version upgrade (<code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">PredatorSenseConfig.msi</code>)
          may reset <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">Settings.json</code> back to{' '}
          <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">&quot;TrueHarmony&quot;:true</code>. Run{' '}
          <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">apply-fix.ps1</code> in PowerShell (or copy{' '}
          <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">Settings.json</code> over the target path and restart PredatorSense).
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold text-slate-900">Verification</h3>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            Open{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
              C:\Users\&lt;user&gt;\AppData\Local\Packages\ULICTekInc.PredatorSenseforNotebook_nt9dgb7efx6bt\LocalCache\Roaming\acerPredatorSense\logs\predatorsense.log
            </code>{' '}
            and confirm no new <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">setDataWithoutScenario: SOUND_MODE</code> or{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">SET_DEVICE_DATA / SOUND_MODE</code> entries appear after restarting/opening PredatorSense.
          </li>
          <li>
            Check{' '}
            <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
              HKLM\SOFTWARE\DTS\APO\&#123;endpoint-guid&#125;\DtsApoCurrOpMode
            </code>{' '}
            stays <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">APO4-Off</code>.
          </li>
        </ol>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold text-slate-900">Rollback</h3>
        <p>
          Close PredatorSense, copy <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded">Settings.json.bak</code> back to{' '}
          <code className="font-mono text-[13px] bg-slate-100 px-1.5 py-0.5 rounded break-all">
            C:\ProgramData\OEM\PredatorSense\Models\Predator PHN16-72\Settings.json
          </code>, and reopen PredatorSense.
        </p>
      </section>
    </article>
  );
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('files');
  const [selectedFileId, setSelectedFileId] = useState<FileId>('README.md');
  const [readmeMode, setReadmeMode] = useState<'formatted' | 'raw'>('formatted');
  const [showWhitespace, setShowWhitespace] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedFile = useMemo(
    () => REPO_FILES.find((file) => file.id === selectedFileId) ?? REPO_FILES[0],
    [selectedFileId]
  );

  const diffLines = useMemo(() => computeLineDiff(settingsBakRaw, settingsRaw), []);
  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const line of diffLines) {
      if (line.type === 'added') added += 1;
      if (line.type === 'removed') removed += 1;
    }
    return { added, removed };
  }, [diffLines]);

  const rawLines = useMemo(() => {
    const normalized = selectedFile.content.replace(/\r\n/g, '\n');
    const lines = normalized.split('\n');
    if (lines.length > 1 && lines[lines.length - 1] === '') {
      lines.pop();
    }
    return lines;
  }, [selectedFile.content]);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('files');
              setSelectedFileId('README.md');
            }}
            className="text-[15px] font-semibold tracking-tight text-slate-900 font-mono whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded"
          >
            {REPO_NAME}
          </a>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Workspace sections">
            <button
              type="button"
              onClick={() => setActiveView('files')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'files'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Files
            </button>
            <button
              type="button"
              onClick={() => setActiveView('diff')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'diff'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Diff
            </button>
            <button
              type="button"
              onClick={() => setActiveView('git')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'git'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Commit &amp; Push
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleCopy(COMMIT_MESSAGE, 'header-commit')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            {copiedKey === 'header-commit' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Copied Message
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Commit Message
              </>
            )}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              Predator PHN16-72 DTS:X Ultra Fix
            </h1>
            <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span>4 repository files</span>
              <span aria-hidden="true">·</span>
              <span>PredatorSense 5.0.1463.0</span>
              <span aria-hidden="true">·</span>
              <span>DTS:X Ultra 1.14.2.0</span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="text-emerald-700 font-medium">+{diffStats.added}</span>{' '}
                <span className="text-rose-700 font-medium">-{diffStats.removed}</span>{' '}
                in Settings.json
              </span>
            </p>
          </div>

          <div className="flex sm:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setActiveView('files')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'files' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Files
            </button>
            <button
              type="button"
              onClick={() => setActiveView('diff')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'diff' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Diff
            </button>
            <button
              type="button"
              onClick={() => setActiveView('git')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'git' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Git
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)] gap-6 items-start">
          <aside className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Repository Files</span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">root /</span>
            </div>

            <ul className="divide-y divide-slate-100">
              {REPO_FILES.map((file) => {
                const isSelected = activeView === 'files' && selectedFileId === file.id;
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFileId(file.id);
                        setActiveView('files');
                      }}
                      className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-slate-100 text-slate-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="mt-0.5">
                        <FileIcon language={file.language} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-mono font-medium truncate">{file.label}</div>
                        <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {getLineCount(file.content)} lines · {formatBytes(file.content)}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate-200 p-2 space-y-1 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setActiveView('diff')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  activeView === 'diff'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/60'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Compare .bak vs Settings.json</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('git')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  activeView === 'git'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/60'
                }`}
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Git Commit Commands</span>
              </button>
            </div>
          </aside>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden min-w-0">
            {activeView === 'files' && (
              <>
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileIcon language={selectedFile.language} />
                    <span className="font-mono text-sm font-semibold text-slate-900 truncate">
                      {selectedFile.id}
                    </span>
                    <span className="hidden md:inline text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      · {rawLines.length} lines · {formatBytes(selectedFile.content)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedFile.id === 'README.md' ? (
                      <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-md">
                        <button
                          type="button"
                          onClick={() => setReadmeMode('formatted')}
                          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            readmeMode === 'formatted' ? 'bg-white text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setReadmeMode('raw')}
                          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            readmeMode === 'raw' ? 'bg-white text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          Raw
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowWhitespace((value) => !value)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          showWhitespace
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {showWhitespace ? 'Hide Whitespace' : 'Show Whitespace'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(selectedFile.content, selectedFile.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === selectedFile.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadFile(selectedFile)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download
                    </button>
                  </div>
                </div>

                {selectedFile.id === 'README.md' && readmeMode === 'formatted' ? (
                  <ReadmeFormattedView />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse font-mono text-[13px] leading-6">
                      <tbody>
                        {rawLines.map((line, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="w-12 select-none text-right pr-4 pl-3 py-0 text-slate-400 tabular-nums align-top border-r border-slate-100">
                              {idx + 1}
                            </td>
                            <td className="pl-4 pr-6 py-0 whitespace-pre text-slate-800">
                              {showWhitespace && selectedFile.id !== 'README.md'
                                ? renderVisibleWhitespace(line)
                                : line || ' '}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {activeView === 'diff' && (
              <>
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm min-w-0">
                    <GitCompare className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                    <span className="font-mono font-semibold text-slate-900 truncate">
                      Settings.json.bak → Settings.json
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="text-emerald-700 font-medium">+{diffStats.added} addition</span>
                    <span className="text-rose-700 font-medium">-{diffStats.removed} deletion</span>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-2.5 bg-slate-50/50 border-b border-slate-200 text-xs text-slate-600">
                  Exact byte-for-byte comparison confirming indentation, tabs, and keys are identical except for{' '}
                  <code className="font-mono text-slate-900">&quot;TrueHarmony&quot;</code>.
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse font-mono text-[13px] leading-6">
                    <tbody>
                      {diffLines.map((line, idx) => {
                        const rowBg =
                          line.type === 'added'
                            ? 'bg-emerald-50 text-emerald-950'
                            : line.type === 'removed'
                            ? 'bg-rose-50 text-rose-950'
                            : 'text-slate-700';
                        const gutterBg =
                          line.type === 'added'
                            ? 'bg-emerald-100/70 text-emerald-800'
                            : line.type === 'removed'
                            ? 'bg-rose-100/70 text-rose-800'
                            : 'text-slate-400';
                        const marker = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

                        return (
                          <tr key={idx} className={rowBg}>
                            <td className={`w-11 select-none text-right px-2 tabular-nums border-r border-slate-100 ${gutterBg}`}>
                              {line.oldLineNo ?? ''}
                            </td>
                            <td className={`w-11 select-none text-right px-2 tabular-nums border-r border-slate-200 ${gutterBg}`}>
                              {line.newLineNo ?? ''}
                            </td>
                            <td className="w-6 select-none text-center font-semibold opacity-75">
                              {marker}
                            </td>
                            <td className="pr-6 pl-1 whitespace-pre">{line.content || ' '}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeView === 'git' && (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-slate-900">Ready to Commit to GitHub</h2>
                  <p className="text-sm text-slate-600">
                    All 4 verbatim files are created at the project root. Push directly to a private{' '}
                    <code className="font-mono text-[13px] text-slate-900">{REPO_NAME}</code> repository with the commit message below.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700">Commit Message</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(COMMIT_MESSAGE, 'commit-msg')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {copiedKey === 'commit-msg' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-[13px] bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-slate-900 break-words">
                    {COMMIT_MESSAGE}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700">Local Terminal Commands</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(GIT_COMMANDS, 'git-commands')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {copiedKey === 'git-commands' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy Commands
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="font-mono text-[13px] leading-6 bg-slate-900 text-slate-100 rounded-md px-4 py-4 overflow-x-auto">
                    {GIT_COMMANDS}
                  </pre>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-700">Included Files (Exact Verbatim)</div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {REPO_FILES.map((file) => (
                      <div key={file.id} className="px-4 py-2.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="font-mono text-sm text-slate-900 truncate">{file.id}</div>
                          <div className="text-xs text-slate-500 truncate">{file.description}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadFile(file)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          Download
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
