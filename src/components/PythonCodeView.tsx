import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode, Terminal } from 'lucide-react';

interface PythonFile {
  path: string;
  content: string;
  bytes: number;
  lines: number;
}

export function PythonCodeView() {
  const [files, setFiles] = useState<PythonFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('app.py');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/python/files')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load Python project files.');
        return res.json() as Promise<{ files: PythonFile[] }>;
      })
      .then((data) => {
        if (active) {
          setFiles(data.files);
          if (data.files.length > 0) setSelectedPath(data.files[0].path);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch files.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const currentFile = files.find((f) => f.path === selectedPath) ?? null;

  async function handleCopy() {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!currentFile) return;
    const blob = new Blob([currentFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFile.path.split('/').pop() || currentFile.path;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#102016]">
            Python + Streamlit Code
          </h1>
          <p className="mt-1 text-xs text-[#5B6B60] font-mono">
            python_app/ · Tested with Python 3.11 (6/6 passing)
          </p>
        </div>
      </div>

      {/* Quick run instructions */}
      <div className="surface-dark rounded-2xl p-5 text-white grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
            <Terminal className="h-4 w-4 text-[#72E6A6]" />
          </div>
          <div>
            <div className="text-xs font-semibold text-white">Run on your laptop</div>
            <div className="text-[11px] text-[#9CC0A9]">Streamlit + Pandas + Plotly + google-genai</div>
          </div>
        </div>
        <pre className="md:col-span-2 px-3.5 py-2.5 rounded-lg bg-black/30 border border-white/10 font-mono text-[11px] text-[#CBE7D5] overflow-x-auto">
          pip install -r python_app/requirements.txt && streamlit run python_app/app.py
        </pre>
      </div>

      {loading ? (
        <div className="surface-card rounded-2xl p-8 text-sm text-[#5B6B60]">
          Loading Python source files...
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-5 text-sm text-[#991B1B]">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* File list */}
          <div className="lg:col-span-3 surface-card rounded-2xl p-3 space-y-1">
            {files.map((file) => {
              const active = file.path === selectedPath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => {
                    setSelectedPath(file.path);
                    setCopied(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#12261C] text-white font-semibold'
                      : 'text-[#314539] hover:bg-[#EEF4EF]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileCode className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#72E6A6]' : 'text-[#6A7F72]'}`} />
                    <span className="font-mono truncate">{file.path}</span>
                  </span>
                  <span className={`font-mono text-[10px] shrink-0 ${active ? 'text-[#9CC0A9]' : 'text-[#7A8A80]'}`}>
                    {file.lines}L
                  </span>
                </button>
              );
            })}
          </div>

          {/* Code preview */}
          <div className="lg:col-span-9 surface-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE3DA] bg-[#F5F8F4] flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-xs font-semibold text-[#102016]">
                python_app/{currentFile?.path}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#102016] bg-white border border-[#CFD9CE] hover:bg-[#EEF4EF] rounded-md cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#15623B]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-white bg-[#15623B] hover:bg-[#104E2E] rounded-md cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
            <pre className="p-5 bg-[#0C1A13] text-[#E4EFE7] text-xs font-mono leading-relaxed overflow-x-auto max-h-[62vh]">
              {currentFile?.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
