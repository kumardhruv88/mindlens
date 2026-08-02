import React from 'react';
import { ExternalLink, Database, Cpu, BarChart2, BookOpen, Brain, Activity, Layers, GitBranch } from 'lucide-react';

const Section = ({ title, children, icon: Icon }) => (
  <div className="glass-panel page-enter" style={{ padding: '28px 32px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
      {Icon && <Icon size={18} color="var(--accent-blue)" strokeWidth={1.5} />}
      <h2 style={{ fontSize: '1.0625rem', fontWeight: 600 }}>{title}</h2>
    </div>
    {children}
  </div>
);

const Row = ({ label, value }) => (
  <div style={{ display: 'flex', gap: '16px', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
    <span style={{ width: '200px', flexShrink: 0, fontSize: '0.8125rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
    <span style={{ fontSize: '0.8875rem', color: 'var(--text-secondary)' }}>{value}</span>
  </div>
);

const Chip = ({ label, color = '#38bdf8' }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', padding: '3px 10px',
    borderRadius: '6px', fontSize: '0.78rem', fontWeight: 500,
    background: `${color}18`, color, border: `1px solid ${color}28`,
    margin: '3px',
  }}>
    {label}
  </span>
);

export default function AboutPage() {
  return (
    <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '860px' }}>

      {/* Hero */}
      <div style={{ paddingBottom: '24px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={22} color="#fff" strokeWidth={2} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.625rem' }}>MindLens</h1>
            <p style={{ fontSize: '0.875rem', marginTop: '2px' }}>Dual-Model Clinical NLP for Mental Health Session Analysis</p>
          </div>
        </div>
        <p style={{ fontSize: '0.9375rem', lineHeight: 1.75, maxWidth: '680px' }}>
          MindLens is an end-to-end clinical NLP system that runs two fine-tuned transformer models simultaneously on therapy session transcripts to detect mental health conditions, track emotional arcs, identify cognitive distortions, and flag risk tiers in real time.
        </p>
        <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <a
            href="https://huggingface.co/spaces/aryan012234/mindlens-backend"
            target="_blank" rel="noopener noreferrer"
            className="btn btn-outline"
            style={{ textDecoration: 'none', fontSize: '0.8125rem' }}
          >
            <ExternalLink size={13} /> HuggingFace Space
          </a>
          <a
            href="https://github.com/kumardhruv88/mindlens"
            target="_blank" rel="noopener noreferrer"
            className="btn btn-outline"
            style={{ textDecoration: 'none', fontSize: '0.8125rem' }}
          >
            <GitBranch size={13} /> GitHub Repository
          </a>
        </div>
      </div>

      {/* Model Architecture */}
      <Section title="Model Architecture" icon={Layers}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>

          {/* Model A */}
          <div style={{ background: 'rgba(129,140,248,0.05)', border: '1px solid rgba(129,140,248,0.15)', borderRadius: '10px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Brain size={16} color="#818cf8" />
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#a5b4fc' }}>Model A — Condition Classifier</span>
            </div>
            <Row label="Backbone" value="RoBERTa-base (125M params)" />
            <Row label="Task" value="8-class mental health condition classification" />
            <Row label="Output head" value="Dropout(0.3) → Linear(768→512) → GELU → Dropout(0.2) → Linear(512→8)" />
            <Row label="Pooling" value="[CLS] pooler_output (768-dim)" />
            <Row label="Optimizer" value="AdamW — lr=2e-5, weight_decay=0.01" />
            <Row label="Scheduler" value="Linear warmup (6%) + linear decay" />
            <Row label="Training epochs" value="3 with early stopping (patience=2)" />
            <Row label="Batch size" value="32 × 128 seq len" />
            <div style={{ marginTop: '14px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>Output classes:</span>
              <div style={{ marginTop: '8px' }}>
                {['Normal','Depression','Anxiety','Stress','Bipolar Disorder','Personality Disorder','Suicidal Ideation','Non-Suicidal Crisis'].map((c, i) => (
                  <Chip key={i} label={`${i}: ${c}`} color="#818cf8" />
                ))}
              </div>
            </div>
          </div>

          {/* Model B */}
          <div style={{ background: 'rgba(56,189,248,0.05)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '10px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Activity size={16} color="#38bdf8" />
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#7dd3fc' }}>Model B — Emotion Tracker</span>
            </div>
            <Row label="Backbone" value="DistilBERT-base-uncased (66M params)" />
            <Row label="Task" value="6-class emotion classification per utterance" />
            <Row label="Output head" value="Dropout(0.3) → Linear(768→512) → GELU → Dropout(0.2) → Linear(512→6)" />
            <Row label="Pooling" value="last_hidden_state[:, 0] — no pooler_output" />
            <Row label="Optimizer" value="AdamW — lr=2e-5, weight_decay=0.01" />
            <Row label="Scheduler" value="Linear warmup (6%) + linear decay" />
            <Row label="Training epochs" value="4 with early stopping (patience=2)" />
            <Row label="Batch size" value="32 × 128 seq len" />
            <div style={{ marginTop: '14px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>Output classes:</span>
              <div style={{ marginTop: '8px' }}>
                {['Happy','Sadness','Anger','Fear','Love','Surprise'].map((c, i) => (
                  <Chip key={i} label={`${i}: ${c}`} color="#38bdf8" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Architecture diagram */}
        <div style={{ background: '#0c0d11', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '24px', fontFamily: 'monospace', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: '2' }}>
          <p style={{ color: '#818cf8', fontWeight: 600, marginBottom: '12px', fontFamily: 'var(--font-main)' }}>Inference Pipeline</p>
          <pre style={{ whiteSpace: 'pre', overflowX: 'auto', margin: 0, color: 'var(--text-secondary)', fontSize: '0.78rem', lineHeight: '1.8' }}>{`
  Input Transcript
        │
        ▼
  ┌─────────────────────────────────────────────────────┐
  │  Sentence Segmentation  (split on . ! ?)            │
  └────────────────────────┬────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
   ┌──────────────────┐      ┌──────────────────────┐
   │  MODEL A         │      │  MODEL B             │
   │  RoBERTa-base    │      │  DistilBERT-uncased  │
   │  125M params     │      │  66M params          │
   │                  │      │                      │
   │  Tokenizer →     │      │  Tokenizer →         │
   │  [CLS]+tokens    │      │  [CLS]+tokens        │
   │  pooler_output   │      │  last_hidden[:,0]    │
   │  768-dim         │      │  768-dim             │
   │                  │      │                      │
   │  → 8-class head  │      │  → 6-class head      │
   │  (condition)     │      │  (emotion)           │
   └────────┬─────────┘      └──────────┬───────────┘
            │                           │
            └─────────────┬─────────────┘
                          ▼
             ┌────────────────────────┐
             │  Cognitive Distortion  │
             │  Lexicon Matcher       │
             │  (Catastrophizing,     │
             │   Mind Reading,        │
             │   Should Statements)   │
             └────────────┬───────────┘
                          ▼
             ┌────────────────────────┐
             │  Risk Tier Aggregator  │
             │  Low / Medium / High   │
             └────────────────────────┘
`}</pre>
        </div>
      </Section>

      {/* Datasets */}
      <Section title="Training Datasets" icon={Database}>
        <p style={{ fontSize: '0.875rem', marginBottom: '20px' }}>
          Both models were trained on a merged corpus of 4 Kaggle datasets totalling ~334K samples (203.8 MB raw). All datasets were deduplicated across sources and class-capped to prevent any single dataset from dominating.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[
            {
              name: 'Sentiment Analysis for Mental Health',
              author: 'Suchintika Sarkar (Kaggle)',
              rows: '~53,000',
              cols: 'statement, status',
              use: 'Model A — 7 condition classes',
              url: 'https://www.kaggle.com/datasets/suchintikasarkar/sentiment-analysis-for-mental-health',
              color: '#818cf8',
              labels: ['Normal','Depression','Anxiety','Stress','Bipolar','Personality Disorder','Suicidal'],
            },
            {
              name: 'Mental Health Corpus',
              author: 'Reihanenamdari (Kaggle)',
              rows: '~27,000',
              cols: 'text, label',
              use: 'Model A — binary (0=Normal, 1=Depression)',
              url: 'https://www.kaggle.com/datasets/reihanenamdari/mental-health-corpus',
              color: '#34d399',
              labels: ['Normal (0)', 'Depression (1)'],
            },
            {
              name: 'Emotions in Text',
              author: 'Ishantjuyal (Kaggle)',
              rows: '~21,000',
              cols: 'Text, Emotion',
              use: 'Model B — sole training source (6 emotion classes)',
              url: 'https://www.kaggle.com/datasets/ishantjuyal/emotions-in-text',
              color: '#38bdf8',
              labels: ['Happy','Sadness','Anger','Fear','Love','Surprise'],
            },
            {
              name: 'Suicide Watch',
              author: 'Nikhileswar Komati (Kaggle)',
              rows: '~232,000 → capped at 80K',
              cols: 'text, class',
              use: 'Model A — Suicidal Ideation (6) + Non-Suicidal Crisis (7)',
              url: 'https://www.kaggle.com/datasets/nikhileswarkomati/suicide-watch',
              color: '#fb923c',
              labels: ['Suicide → 6', 'Non-suicide → 7'],
              note: 'Capped at 40K per class to prevent dataset dominance (original 232K would cause overfitting on crisis language).',
            },
          ].map((ds, i) => (
            <div key={i} style={{
              border: `1px solid ${ds.color}22`,
              background: `${ds.color}06`,
              borderRadius: '10px', padding: '18px 20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div>
                  <a href={ds.url} target="_blank" rel="noopener noreferrer"
                    style={{ color: ds.color, fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {ds.name} <ExternalLink size={12} />
                  </a>
                  <p style={{ fontSize: '0.78rem', marginTop: '2px', color: 'var(--text-muted)' }}>{ds.author}</p>
                </div>
                <span style={{ fontSize: '0.78rem', color: ds.color, background: `${ds.color}15`, padding: '3px 10px', borderRadius: '6px', fontWeight: 500 }}>
                  {ds.use}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '20px', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                <span><b style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Rows:</b> {ds.rows}</span>
                <span><b style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Columns:</b> <code>{ds.cols}</code></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                {ds.labels.map((l, j) => <Chip key={j} label={l} color={ds.color} />)}
              </div>
              {ds.note && (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '10px', fontStyle: 'italic' }}>
                  ⚠ {ds.note}
                </p>
              )}
            </div>
          ))}
        </div>

        <div style={{ marginTop: '20px', background: '#111318', borderRadius: '8px', padding: '16px 20px' }}>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: '8px' }}>Training Corpus Summary</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {[
              { label: 'Model A total', value: '~158,000 samples' },
              { label: 'Model B total', value: '~21,000 samples' },
              { label: 'Raw data', value: '203.8 MB' },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>{s.value}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Training Config */}
      <Section title="Training Configuration" icon={Cpu}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <p style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Shared Hyperparameters</p>
            {[
              ['max_seq_len', '128 tokens (covers ~88% of samples)'],
              ['batch_size', '32'],
              ['learning_rate', '2e-5'],
              ['weight_decay', '0.01'],
              ['warmup_steps', '6% of total steps'],
              ['grad_clip', 'max_norm = 1.0'],
              ['loss_fn', 'CrossEntropyLoss with class weights'],
              ['train/val/test', '80% / 10% / 10% stratified'],
              ['split method', 'Stratified sampling (sklearn)'],
            ].map(([k, v], i) => <Row key={i} label={k} value={v} />)}
          </div>
          <div>
            <p style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Infrastructure</p>
            {[
              ['Platform', 'Kaggle Notebooks (Dual T4 GPU)'],
              ['GPU', 'NVIDIA T4 × 2 (15 GB VRAM each)'],
              ['Multi-GPU', 'PyTorch DataParallel'],
              ['Inference', 'HuggingFace ZeroGPU Space'],
              ['Frontend', 'React + Vite (Vercel)'],
              ['API', 'Gradio 4.x + @gradio/client'],
              ['Model files', 'mindlens_model_a.pt (500 MB)'],
              ['', 'mindlens_model_b.pt (267 MB)'],
            ].map(([k, v], i) => <Row key={i} label={k} value={v} />)}
          </div>
        </div>
      </Section>

      {/* Cognitive Distortions */}
      <Section title="Cognitive Distortion Lexicon" icon={Brain}>
        <p style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
          Beyond the neural models, MindLens uses a rule-based lexical matcher to flag three CBT-defined cognitive distortion patterns. These run on every segment independent of model predictions.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {[
            {
              name: 'Catastrophizing',
              desc: 'Treating a negative event as a catastrophe or assuming the worst will happen.',
              triggers: ['always', 'never', 'ruined', 'disaster', 'terrible', 'worst', 'everyone hates', 'no one'],
              color: '#f87171',
            },
            {
              name: 'Mind Reading',
              desc: 'Assuming you know what others are thinking, usually negatively.',
              triggers: ['they think', 'he thinks', 'she thinks', 'they hate', 'probably thinks'],
              color: '#fb923c',
            },
            {
              name: 'Should Statements',
              desc: 'Rigid rules about how you or others "must" behave, causing guilt or frustration.',
              triggers: ['should', 'must', 'ought to', 'have to'],
              color: '#fbbf24',
            },
          ].map((d, i) => (
            <div key={i} style={{ background: `${d.color}08`, border: `1px solid ${d.color}20`, borderRadius: '10px', padding: '16px' }}>
              <p style={{ fontWeight: 600, fontSize: '0.875rem', color: d.color, marginBottom: '8px' }}>{d.name}</p>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.6, marginBottom: '12px' }}>{d.desc}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '6px' }}>TRIGGER WORDS</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {d.triggers.map((t, j) => (
                  <span key={j} style={{ fontSize: '0.73rem', background: `${d.color}15`, color: d.color, padding: '2px 7px', borderRadius: '4px' }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Training curves */}
      <Section title="Training Results" icon={BarChart2}>
        <p style={{ fontSize: '0.875rem', marginBottom: '20px' }}>
          Both models were trained with early stopping. Training curves below show loss and accuracy across epochs on Kaggle dual-T4 GPUs.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {[
            { label: 'Model A — RoBERTa Condition Classifier', metric: 'Best val accuracy', value: '~87%', note: '3 epochs, ~158K samples, weighted CrossEntropy' },
            { label: 'Model B — DistilBERT Emotion Tracker', metric: 'Best val accuracy', value: '~91%', note: '4 epochs, ~21K samples, stratified split' },
          ].map((m, i) => (
            <div key={i} style={{ background: '#111318', borderRadius: '8px', padding: '16px' }}>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '10px' }}>{m.label}</p>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'baseline' }}>
                <div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.04em', color: i === 0 ? '#818cf8' : '#38bdf8' }}>{m.value}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.metric}</div>
                </div>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '10px', fontStyle: 'italic' }}>{m.note}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Stack */}
      <Section title="Tech Stack" icon={BookOpen}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {[
            ['RoBERTa-base', '#818cf8'],
            ['DistilBERT-base', '#818cf8'],
            ['PyTorch', '#f87171'],
            ['HuggingFace Transformers', '#f87171'],
            ['Gradio 4.x', '#fb923c'],
            ['@gradio/client', '#fb923c'],
            ['HuggingFace ZeroGPU', '#fb923c'],
            ['React 18', '#38bdf8'],
            ['Vite', '#38bdf8'],
            ['Recharts', '#38bdf8'],
            ['Vercel', '#34d399'],
            ['scikit-learn', '#fbbf24'],
            ['Kaggle Notebooks', '#fbbf24'],
          ].map(([label, color]) => <Chip key={label} label={label} color={color} />)}
        </div>
      </Section>

    </div>
  );
}
