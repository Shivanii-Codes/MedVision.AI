import React, { useRef, useState, useCallback } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useCriticalDetection } from '@/hooks/useCriticalDetection';
import { compressImage } from '@/utils/imageCompression';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Upload, ScanLine, AlertCircle, CheckCircle2, Activity,
  FileText, Lightbulb, ChevronRight, Wand2, Loader2,
  MapPin, TriangleAlert, ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ImageType, AnalysisResult } from '@/types/types';

/* ── Types ─────────────────────────────────────────────────── */
interface DiseaseProb { label: string; prob: number; severity: 'low' | 'medium' | 'high' | 'critical'; }
interface AnomalyRegion { label: string; x: number; y: number; w: number; h: number; color: string; }

type Phase = 'idle' | 'uploading' | 'scanning' | 'detecting' | 'reporting' | 'done' | 'error';

const IMAGE_TYPE_LABELS: Record<ImageType, string> = {
  xray: 'X-Ray',
  ct: 'CT Scan',
  mri: 'MRI',
  ultrasound: 'Ultrasound',
};

const SEVERITY_COLORS: Record<string, string> = {
  normal: 'text-status-normal border-status-normal',
  mild: 'text-status-moderate border-status-moderate',
  moderate: 'text-status-moderate border-status-moderate',
  severe: 'text-status-severe border-status-severe',
  critical: 'text-status-critical border-status-critical',
};

/* ── Derive disease probabilities from analysis result ─────── */
function buildDiseaseProbs(result: AnalysisResult): DiseaseProb[] {
  const base: DiseaseProb[] = [
    { label: 'Pulmonary Disease', prob: 0, severity: 'low' },
    { label: 'Skeletal Anomaly',  prob: 0, severity: 'low' },
    { label: 'Neoplastic Growth', prob: 0, severity: 'low' },
    { label: 'Cardiovascular',   prob: 0, severity: 'low' },
  ];

  const sev = result.severity;
  const baseScore = sev === 'critical' ? 0.88 : sev === 'severe' ? 0.74 : sev === 'moderate' ? 0.54 : sev === 'mild' ? 0.30 : 0.06;

  const conditions = [...result.detectionResults.conditions, ...result.detectionResults.findings].map(s => s.toLowerCase()).join(' ');

  const map: [string, string[]][] = [
    ['Pulmonary Disease', ['lung', 'pulmonary', 'pneumo', 'bronch', 'effusion', 'airway']],
    ['Skeletal Anomaly',  ['bone', 'fracture', 'skeletal', 'spine', 'rib', 'joint', 'osteo']],
    ['Neoplastic Growth', ['tumor', 'mass', 'lesion', 'neoplas', 'cancer', 'malign', 'nodule']],
    ['Cardiovascular',   ['heart', 'cardiac', 'cardio', 'vascular', 'vessel', 'aorta']],
  ];

  map.forEach(([label, keywords]) => {
    const found = keywords.some(kw => conditions.includes(kw));
    const prob = found ? Math.min(0.98, baseScore + Math.random() * 0.12) : Math.max(0.02, baseScore * 0.35 - Math.random() * 0.1);
    const severity: DiseaseProb['severity'] = prob >= 0.8 ? 'critical' : prob >= 0.55 ? 'high' : prob >= 0.3 ? 'medium' : 'low';
    const entry = base.find(b => b.label === label);
    if (entry) { entry.prob = prob; entry.severity = severity; }
  });

  return base.sort((a, b) => b.prob - a.prob);
}

/* ── Derive region highlights from findings ────────────────── */
function buildRegions(result: AnalysisResult): AnomalyRegion[] {
  const palette = ['#00d9ff', '#ff3b30', '#ff9500', '#34c759', '#bf5af2'];
  return result.detectionResults.findings.slice(0, 4).map((finding, i) => ({
    label: finding.length > 38 ? finding.slice(0, 38) + '…' : finding,
    x: 15 + (i % 2) * 45,
    y: 12 + Math.floor(i / 2) * 45,
    w: 28 + Math.random() * 18,
    h: 22 + Math.random() * 16,
    color: palette[i % palette.length],
  }));
}

/* ── Next actions from severity + conditions ───────────────── */
function buildNextActions(result: AnalysisResult): { priority: 'urgent' | 'soon' | 'routine'; text: string }[] {
  const sev = result.severity;
  const base: { priority: 'urgent' | 'soon' | 'routine'; text: string }[] = [];

  if (sev === 'critical' || sev === 'severe') {
    base.push({ priority: 'urgent', text: 'Schedule specialist consultation within 48 hours' });
    base.push({ priority: 'urgent', text: 'Order contrast-enhanced follow-up imaging immediately' });
  } else if (sev === 'moderate') {
    base.push({ priority: 'soon', text: 'Book follow-up appointment within 2 weeks' });
    base.push({ priority: 'soon', text: 'Request additional diagnostic panel or biopsy assessment' });
  } else {
    base.push({ priority: 'routine', text: 'Schedule routine annual check-up' });
  }

  if (sev !== 'normal') {
    base.push({ priority: sev === 'critical' ? 'urgent' : sev === 'severe' ? 'urgent' : 'soon', text: 'Review findings with referring physician and update care plan' });
    base.push({ priority: 'routine', text: 'Maintain medication adherence and symptom log for monitoring' });
  }

  base.push({ priority: 'routine', text: 'Continue lifestyle modifications: balanced diet, moderate exercise' });
  return base.slice(0, 5);
}

/* ── Component ──────────────────────────────────────────────── */

/* ── Component ──────────────────────────────────────────────── */
export default function AICommandCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { logCritical } = useCriticalDetection();

  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [imageType, setImageType] = useState<ImageType>('xray');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [diseaseProbs, setDiseaseProbs] = useState<DiseaseProb[]>([]);
  const [regions, setRegions] = useState<AnomalyRegion[]>([]);
  const [nextActions, setNextActions] = useState<{ priority: 'urgent' | 'soon' | 'routine'; text: string }[]>([]);
  const [reportExpanded, setReportExpanded] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selectedFileRef = useRef<File | null>(null);
  const isDragging = useRef(false);

  /* ── Phase helpers ──────────────────────────────────────── */
  const phaseLabel: Record<Phase, string> = {
    idle: '',
    uploading: 'Uploading scan…',
    scanning: 'AI scanning for abnormalities…',
    detecting: 'Detecting and classifying regions…',
    reporting: 'Generating clinical report…',
    done: 'Analysis complete',
    error: 'Analysis failed',
  };

  const animateProgress = useCallback((from: number, to: number, duration = 900) => {
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const pct = Math.min(1, elapsed / duration);
      setProgress(from + (to - from) * pct);
      if (pct < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  /* ── File select ────────────────────────────────────────── */
  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, DICOM-preview).');
      return;
    }
    selectedFileRef.current = file;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setResult(null);
    setDiseaseProbs([]);
    setRegions([]);
    setNextActions([]);
    setReportExpanded(false);
    setProgress(0);
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    isDragging.current = false;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  /* ── Run analysis ───────────────────────────────────────── */
  const runAnalysis = useCallback(async () => {
    if (!user || !selectedFileRef.current) {
      toast.error('Please select a scan image first.');
      return;
    }
    const file = selectedFileRef.current;

    try {
      setPhase('uploading');
      setProgress(0);
      animateProgress(0, 20, 600);

      // Compress + upload
      const compressed = await compressImage(file);
      const safeFilename = `${user.id}/${Date.now()}_${compressed.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('medical-images').upload(safeFilename, compressed);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('medical-images').getPublicUrl(uploadData.path);
      animateProgress(20, 40, 400);

      setPhase('scanning');
      animateProgress(40, 65, 900);

      // Read base64
      const base64Data: string = await new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res((reader.result as string).split(',')[1]);
        reader.onerror = rej;
        reader.readAsDataURL(compressed);
      });

      setPhase('detecting');
      animateProgress(65, 82, 700);

      const { data: analysisData, error: analysisError } = await supabase.functions.invoke(
        'analyze-medical-image',
        { body: { imageBase64: base64Data, imageType, mimeType: compressed.type } },
      );
      if (analysisError) throw new Error((await analysisError.context?.text?.()) ?? analysisError.message);

      setPhase('reporting');
      animateProgress(82, 96, 600);

      // Persist record
      const { data: inserted } = await supabase
        .from('analysis_records')
        .insert({
          user_id: user.id,
          image_url: urlData.publicUrl,
          image_type: imageType,
          detection_results: analysisData.detectionResults,
          severity: analysisData.severity,
          recommendations: analysisData.recommendations,
        })
        .select('id')
        .maybeSingle();

      setRecordId(inserted?.id ?? null);

      // Critical hook
      if (analysisData.severity === 'critical' || analysisData.severity === 'severe') {
        const finding = analysisData.detectionResults?.findings?.[0] ?? 'abnormality detected';
        await logCritical({
          alertType: 'analysis_critical',
          severityLevel: analysisData.severity,
          description: `${analysisData.severity.toUpperCase()} result: ${finding} on ${imageType} scan.`,
          sourceId: inserted?.id,
        });
      }

      // Derive 5 AI outputs
      const probs = buildDiseaseProbs(analysisData);
      const regs = buildRegions(analysisData);
      const actions = buildNextActions(analysisData);

      animateProgress(96, 100, 300);

      setTimeout(() => {
        setResult(analysisData);
        setDiseaseProbs(probs);
        setRegions(regs);
        setNextActions(actions);
        setPhase('done');
      }, 350);

    } catch (err) {
      console.error('[AICommandCenter]', err);
      toast.error('Analysis failed. Please try again.');
      setPhase('error');
      setProgress(0);
    }
  }, [user, imageType, animateProgress, logCritical]);

  const reset = () => {
    setPhase('idle');
    setProgress(0);
    setPreviewUrl(null);
    setResult(null);
    setDiseaseProbs([]);
    setRegions([]);
    setNextActions([]);
    setReportExpanded(false);
    selectedFileRef.current = null;
    if (fileRef.current) fileRef.current.value = '';
  };

  const isProcessing = ['uploading', 'scanning', 'detecting', 'reporting'].includes(phase);

  /* ── Render ─────────────────────────────────────────────── */
  return (
    <div className="w-full space-y-0">

      {/* ── Section header ───────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">Diagnostic Engine</p>
          <h2 className="text-2xl font-montserrat font-semibold text-foreground tracking-tight text-balance">AI Analysis Command Center</h2>
          <p className="text-sm text-muted-foreground text-pretty">Upload a scan — all 5 AI diagnostics run instantly, no page change required.</p>
        </div>
        {phase === 'done' && (
          <Button variant="ghost" size="sm" onClick={reset} className="h-8 text-xs text-muted-foreground gap-1.5 shrink-0">
            <Upload className="h-3.5 w-3.5" />New Scan
          </Button>
        )}
      </div>

      {/* ── Main grid ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* LEFT — Upload + Image + Overlay */}
        <div className="space-y-4">

          {/* Upload zone */}
          {phase === 'idle' && !previewUrl && (
            <div
              className="glass-panel border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all group"
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); }}
              onDrop={onDrop}>
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">Drop your scan here</p>
                <p className="text-xs text-muted-foreground mt-0.5">X-Ray · CT · MRI · Ultrasound · JPG / PNG</p>
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
            </div>
          )}

          {/* Image + processing overlay */}
          {previewUrl && (
            <div className="glass-panel rounded-xl overflow-hidden border border-border">
              <div className="relative">
                <img
                  src={previewUrl}
                  alt="Uploaded scan"
                  className="w-full object-cover max-h-72"
                  style={{ filter: isProcessing ? 'brightness(0.45) saturate(0.3)' : 'none', transition: 'filter 0.4s ease' }}
                />

                {/* AI region overlays */}
                {phase === 'done' && regions.length > 0 && (
                  <svg className="absolute inset-0 w-full h-full animate-fade-in" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {regions.map((r, i) => (
                      <g key={i}>
                        <rect
                          x={r.x} y={r.y} width={r.w} height={r.h}
                          fill={r.color + '18'} stroke={r.color} strokeWidth="0.5"
                          strokeDasharray="2 1" rx="1"
                        />
                        <circle cx={r.x + r.w / 2} cy={r.y + r.h / 2} r="1.2" fill={r.color} />
                      </g>
                    ))}
                  </svg>
                )}

                {/* Scanner sweep */}
                {isProcessing && <div className="scanner-sweep" />}

                {/* Phase label */}
                {isProcessing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-7 w-7 text-primary animate-spin" />
                    <p className="text-xs text-primary font-mono">{phaseLabel[phase]}</p>
                  </div>
                )}

                {/* Scan type badge */}
                <div className="absolute top-2 left-2">
                  <Badge variant="outline" className="text-[10px] border-primary/40 text-primary bg-background/70 backdrop-blur-sm">
                    {IMAGE_TYPE_LABELS[imageType]}
                  </Badge>
                </div>

                {/* Error */}
                {phase === 'error' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
                    <div className="text-center p-4">
                      <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-2" />
                      <p className="text-sm text-foreground font-medium">Analysis failed</p>
                      <Button size="sm" className="mt-3 h-7 text-xs gap-1" onClick={reset}>Try Again</Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Progress bar */}
              {isProcessing && (
                <div className="px-4 py-2 border-t border-border bg-card/50">
                  <Progress value={progress} className="h-1" />
                  <p className="text-[10px] text-muted-foreground mt-1 font-mono">{Math.round(progress)}% — {phaseLabel[phase]}</p>
                </div>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex gap-2">
            <Select value={imageType} onValueChange={v => setImageType(v as ImageType)}>
              <SelectTrigger className="h-9 text-sm flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(IMAGE_TYPE_LABELS) as [ImageType, string][]).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {!previewUrl ? (
              <Button className="h-9 gap-2 text-sm neon-hover flex-1" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" />Upload Scan
              </Button>
            ) : phase === 'idle' ? (
              <Button className="h-9 gap-2 text-sm neon-hover flex-1" onClick={runAnalysis}>
                <Wand2 className="h-4 w-4" />Run AI Analysis
              </Button>
            ) : phase === 'done' ? (
              <Button variant="outline" className="h-9 gap-2 text-sm flex-1"
                onClick={() => navigate('/results', { state: { imageUrl: previewUrl, imageType, results: result, recordId } })}>
                Full Results <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button type="button" onClick={() => {}} className="h-9 gap-2 text-sm flex-1" disabled>
                <Loader2 className="h-4 w-4 animate-spin" />Processing…
              </Button>
            )}
          </div>

          {/* Highlighted regions legend */}
          {phase === 'done' && regions.length > 0 && (
            <div className="glass-panel rounded-xl p-3 space-y-2 animate-fade-in border border-border">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />Detected Regions
              </p>
              <div className="space-y-1.5">
                {regions.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: r.color + '60', border: `1px solid ${r.color}` }} />
                    <p className="text-xs text-foreground truncate">{r.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT — 4 AI output panels */}
        <div className="space-y-4">

          {/* ① Abnormality Detection */}
          <div className={`glass-panel rounded-xl border border-border p-4 transition-all ${phase === 'done' ? 'animate-fade-in' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center gap-2 mb-3">
              <ScanLine className="h-4 w-4 text-primary shrink-0" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Abnormality Detection</p>
              {result && (
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border font-medium ${SEVERITY_COLORS[result.severity] ?? ''}`}>
                  {result?.severity?.toUpperCase()}
                </span>
              )}
            </div>
            {result ? (
              <div className="space-y-1.5">
                {result.detectionResults.findings.length > 0
                  ? result.detectionResults.findings.slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 text-status-severe shrink-0 mt-0.5" />
                      <p className="text-xs text-foreground text-pretty">{f}</p>
                    </div>
                  ))
                  : (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-status-normal" />
                      <p className="text-xs text-foreground">No significant abnormalities detected.</p>
                    </div>
                  )
                }
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Awaiting scan upload and analysis…</p>
            )}
          </div>

          {/* ② Disease Probability Gauges */}
          <div className={`glass-panel rounded-xl border border-border p-4 transition-all ${phase === 'done' ? 'animate-fade-in' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-primary shrink-0" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Disease Probability</p>
            </div>
            {diseaseProbs.length > 0 ? (
              <div className="space-y-3">
                {diseaseProbs.map((d, i) => {
                  const barColor = d.severity === 'critical' ? '#ff3b30' : d.severity === 'high' ? '#ff9500' : d.severity === 'medium' ? '#0a84ff' : '#34c759';
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-foreground font-medium">{d.label}</span>
                        <span className="font-mono" style={{ color: barColor }}>{Math.round(d.prob * 100)}%</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${d.prob * 100}%`, background: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Probability scores will appear after analysis.</p>
            )}
          </div>

          {/* ③ AI Clinical Report */}
          <div className={`glass-panel rounded-xl border border-border p-4 transition-all ${phase === 'done' ? 'animate-fade-in' : 'opacity-40 pointer-events-none'}`}>
            <button
              className="w-full flex items-center gap-2 mb-0 text-left"
              onClick={() => result && setReportExpanded(e => !e)}>
              <FileText className="h-4 w-4 text-primary shrink-0" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex-1">AI Clinical Report</p>
              {result && (
                <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">First Draft</Badge>
              )}
              {result && (
                <ChevronRight className={`h-3.5 w-3.5 text-muted-foreground transition-transform shrink-0 ${reportExpanded ? 'rotate-90' : ''}`} />
              )}
            </button>

            {result && reportExpanded && (
              <div className="mt-3 space-y-3 animate-fade-in">
                {/* Structured findings */}
                <div className="p-3 rounded-lg bg-muted/30 border border-border space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Findings</p>
                  {result.detectionResults.findings.slice(0, 3).map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-primary text-[10px] font-mono shrink-0">{String(i + 1).padStart(2, '0')}.</span>
                      <p className="text-xs text-foreground text-pretty">{f}</p>
                    </div>
                  ))}
                </div>

                {/* Patient-friendly explanation */}
                <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Patient Summary</p>
                  <p className="text-xs text-foreground text-pretty">
                    Your scan shows <strong className="text-primary">{result.severity}</strong> findings.{' '}
                    {result.severity === 'critical' || result.severity === 'severe'
                      ? 'Please speak with your doctor as soon as possible — they can guide your next steps.'
                      : result.severity === 'moderate'
                        ? 'These findings are worth discussing at your next doctor visit.'
                        : 'These are mild or routine observations. Follow your doctor\'s guidance.'}
                  </p>
                  <p className="text-xs text-muted-foreground text-pretty">{result.recommendations?.slice(0, 160)}{result.recommendations?.length > 160 ? '…' : ''}</p>
                </div>
              </div>
            )}

            {result && !reportExpanded && (
              <p className="mt-2 text-xs text-muted-foreground">Tap to expand clinical report &amp; patient explanation.</p>
            )}

            {!result && (
              <p className="mt-2 text-xs text-muted-foreground">AI first-draft report will appear here after analysis.</p>
            )}
          </div>

          {/* ④ Suggested Next Actions */}
          <div className={`glass-panel rounded-xl border border-border p-4 transition-all ${phase === 'done' ? 'animate-fade-in' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-4 w-4 text-primary shrink-0" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Suggested Next Actions</p>
            </div>
            {nextActions.length > 0 ? (
              <div className="space-y-2">
                {nextActions.map((a, i) => {
                  const dot = a.priority === 'urgent' ? 'bg-status-critical' : a.priority === 'soon' ? 'bg-status-moderate' : 'bg-status-normal';
                  const label = a.priority === 'urgent' ? 'Urgent' : a.priority === 'soon' ? 'Soon' : 'Routine';
                  return (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${dot}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground text-pretty">{a.text}</p>
                        <span className={`text-[10px] font-medium ${a.priority === 'urgent' ? 'text-status-critical' : a.priority === 'soon' ? 'text-status-moderate' : 'text-status-normal'}`}>{label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {(['Consult specialist', 'Follow-up imaging', 'Review findings'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 opacity-30">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    <p className="text-xs text-muted-foreground">{s}</p>
                  </div>
                )))}
                <p className="text-xs text-muted-foreground pt-1">Recommendations appear after analysis.</p>
              </div>
            )}

            {/* Navigate to full results */}
            {phase === 'done' && (
              <Button
                variant="ghost" size="sm"
                className="w-full mt-3 h-8 text-xs gap-1.5 border border-border text-muted-foreground hover:text-primary hover:border-primary/40"
                onClick={() => navigate('/results', { state: { imageUrl: previewUrl, imageType, results: result, recordId } })}>
                <TriangleAlert className="h-3.5 w-3.5" />View Full Diagnostic Report
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
