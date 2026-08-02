import React, { useState, useEffect } from 'react';
import { Client } from "@gradio/client";
import { useLocation } from 'react-router-dom';
import { AlertCircle, FileAudio, FileText, Send, CheckCircle2, LineChart, ShieldAlert, Brain, ChevronRight } from 'lucide-react';
import { LineChart as RechartsLine, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function TranscriptAnalyzer() {
  const [transcript, setTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('arc'); // 'arc', 'risk', 'distortions'
  const location = useLocation();

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }
  }, [location.state]);

  const handleAnalyze = async () => {
    if (!transcript.trim()) return;
    setIsAnalyzing(true);
    setErrorMsg('');
    
    try {
      const client = await Client.connect(
        "aryan012234/mindlens-backend",
        { hf_token: import.meta.env.VITE_HF_TOKEN || undefined }
      );
      
      const result = await client.predict("/run_inference_gradio", [
        transcript
      ]);
      
      const data = JSON.parse(result.data[0]);
      
      setAnalysisResult(data);
      try {
        // Build emotion arc + distortion stats from real segments
        const emotionVal = { 'joy': 1, 'love': 0.8, 'surprise': 0.5, 'neutral': 0, 'fear': -0.5, 'anger': -0.8, 'sadness': -1, 'happy': 1, 'anger': -0.8 };
        const allDistortions = data.segments.flatMap(s => s.cognitive_distortion || []);
        const distortionCounts = allDistortions.reduce((acc, d) => { acc[d] = (acc[d] || 0) + 1; return acc; }, {});
        const dominantDistortion = Object.keys(distortionCounts).sort((a, b) => distortionCounts[b] - distortionCounts[a])[0] || 'None';
        const conditionCounts = data.segments.reduce((acc, s) => { acc[s.condition] = (acc[s.condition] || 0) + 1; return acc; }, {});
        const dominantCondition = Object.keys(conditionCounts).sort((a, b) => conditionCounts[b] - conditionCounts[a])[0] || 'Normal';
        const avgCondConf = data.segments.length ? (data.segments.reduce((s, seg) => s + seg.condition_confidence, 0) / data.segments.length) : 0;

        const sessionEntry = {
          id: 'TEST-001 (Recent)',
          lastSession: new Date().toISOString().split('T')[0],
          risk: data.overall_risk_tier,
          sessions: 1,
          result: data,
          dominantDistortion,
          dominantCondition,
          avgCondConf,
          emotionArc: data.segments.map((seg, i) => ({
            index: i + 1,
            label: `S${i + 1}`,
            value: emotionVal[seg.emotion] ?? 0,
            emotion: seg.emotion,
            condition: seg.condition,
            conditionScore: seg.condition_confidence
          }))
        };
        localStorage.setItem('recent_session_analysis', JSON.stringify(sessionEntry));
        // Also store in session history
        const history = JSON.parse(localStorage.getItem('session_history') || '[]');
        history.unshift({ ...sessionEntry, timestamp: Date.now() });
        localStorage.setItem('session_history', JSON.stringify(history.slice(0, 10)));
      } catch (e) { console.error('Failed to save to localStorage', e); }
    } catch (error) {
      console.error("Backend call failed:", error);
      setErrorMsg("Analysis failed. The AI backend may be starting up (ZeroGPU cold start takes ~30s). Please try again.");
      throw error;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (tier) => {
    switch(tier?.toLowerCase()) {
      case 'high': return 'var(--risk-high)';
      case 'medium': return 'var(--risk-medium)';
      case 'low': return 'var(--risk-low)';
      default: return 'var(--text-secondary)';
    }
  };

  const getEmotionArcData = () => {
    if (!analysisResult) return [];
    const emotionVal = { 'joy': 1, 'love': 0.8, 'surprise': 0.5, 'neutral': 0, 'fear': -0.5, 'anger': -0.8, 'sadness': -1 };
    return analysisResult.segments.map((seg, i) => ({
      index: i + 1,
      emotion: seg.emotion,
      value: emotionVal[seg.emotion] || 0,
      text: seg.text.substring(0, 30) + '...'
    }));
  };

  // Find all distortions
  const allDistortions = analysisResult ? analysisResult.segments.filter(s => s.cognitive_distortion.length > 0) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      <header className="glass-panel" style={{ padding: '20px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '4px', fontWeight: 200 }}>Transcript Analyzer</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 300 }}>Dual-model real-time condition and emotion inference</p>
        </div>
        {analysisResult && (
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Overall Risk Tier</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: getRiskColor(analysisResult.overall_risk_tier), marginTop: '4px' }}>
                <AlertCircle size={20} />
                <span style={{ fontWeight: 400, fontSize: '1.25rem' }}>{analysisResult.overall_risk_tier}</span>
              </div>
            </div>
            <button className="btn btn-outline" onClick={() => setAnalysisResult(null)} style={{ marginLeft: '16px' }}>New Analysis</button>
          </div>
        )}
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: analysisResult ? '1fr 1fr' : '1fr', gap: '24px', flex: 1, minHeight: 0 }}>
        
        {/* LEFT COLUMN: Input or Annotated Text */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.2rem', fontWeight: 300 }}>
              <FileText size={20} color="var(--accent-primary)" />
              {analysisResult ? 'Annotated Output' : 'Input Transcript'}
            </h3>
            {!analysisResult && (
              <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                <FileAudio size={14} /> Upload Audio
              </button>
            )}
          </div>
          
          {!analysisResult ? (
            <>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', alignSelf: 'center', marginRight: '8px' }}>Try an example:</span>
                <button 
                  className="btn" 
                  style={{ padding: '4px 10px', fontSize: '0.8rem', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setTranscript("I just feel completely drained all the time. Getting out of bed is exhausting. I know I should go to work and be productive, but I feel like everyone hates me there anyway. Last week my manager asked for an update on a project and I just know she thinks I'm incompetent. It's a disaster. I'm never going to get a promotion, my career is ruined. Sometimes I wish I could just disappear and not have to deal with any of this anymore. But then yesterday my sister called me to say she's having a baby, and for a few minutes I actually felt really happy and excited for her. It just doesn't last though.")}
                >
                  Mixed Depression (High Risk)
                </button>
                <button 
                  className="btn" 
                  style={{ padding: '4px 10px', fontSize: '0.8rem', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setTranscript("I was at the grocery store yesterday and out of nowhere I couldn't breathe. My heart started pounding so fast I thought I was having a heart attack. I was terrified. I just know if I go back there it's going to happen again. I can't ever leave the house now, it's just too dangerous. Everyone was staring at me and I felt so humiliated. I should be able to do normal things like a normal person.")}
                >
                  Panic Disorder (High Risk)
                </button>
                <button 
                  className="btn" 
                  style={{ padding: '4px 10px', fontSize: '0.8rem', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setTranscript("My partner and I had a huge fight last night. He is always ignoring me when he comes home from work. He never listens to a word I say. It makes me so furiously angry. I just screamed at him that he's a terrible husband. Now he's not talking to me, and I'm scared he's going to leave me. If he leaves me, I'll have nothing and my life will be over. I'm so sad today.")}
                >
                  Relationship Conflict (Med Risk)
                </button>
                <button 
                  className="btn" 
                  style={{ padding: '4px 10px', fontSize: '0.8rem', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setTranscript("Work has been really busy lately and I'm feeling a bit overwhelmed. I have three deadlines coming up this week. I was a bit stressed yesterday and snapped at my coworker, which I feel bad about. But I took some time to meditate this morning and I'm feeling more grounded. I'm just going to take it one step at a time and do my best.")}
                >
                  General Stress (Low Risk)
                </button>
              </div>
              {errorMsg && (
                <div style={{ padding: '12px', marginBottom: '8px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: '#fca5a5', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                  <AlertCircle size={16} />
                  <span>{errorMsg}</span>
                </div>
              )}
              <textarea 
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste therapy session transcript here to begin dual-model inference..."
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '24px',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-main)',
                  fontSize: '1.05rem',
                  fontWeight: 300,
                  resize: 'none',
                  outline: 'none',
                  lineHeight: 1.6
                }}
              />
              <button 
                className="btn btn-primary" 
                onClick={handleAnalyze} 
                disabled={isAnalyzing || !transcript.trim()}
                style={{ alignSelf: 'flex-end', opacity: (!transcript.trim() || isAnalyzing) ? 0.5 : 1, padding: '12px 24px' }}
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze Transcript'}
                {!isAnalyzing && <Send size={18} />}
              </button>
            </>
          ) : (
            <div style={{ 
              flex: 1, 
              overflowY: 'auto', 
              backgroundColor: 'rgba(255,255,255,0.02)', 
              borderRadius: '12px', 
              padding: '24px',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}>
              {analysisResult.segments.map((seg, idx) => (
                <div key={idx} style={{ 
                  padding: '16px', 
                  borderRadius: '8px', 
                  backgroundColor: seg.condition !== 'Normal' ? 'rgba(249, 115, 22, 0.05)' : 'transparent',
                  borderLeft: seg.condition !== 'Normal' ? '3px solid var(--risk-medium)' : '3px solid transparent',
                  transition: 'all 0.2s'
                }}>
                  <p style={{ marginBottom: '12px', lineHeight: 1.7, fontSize: '1.05rem', fontWeight: 300 }}>{seg.text}</p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    
                    {seg.condition !== 'Normal' && (
                      <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', backgroundColor: 'rgba(249, 115, 22, 0.15)', color: '#fdba74', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(249, 115, 22, 0.3)' }}>
                        <CheckCircle2 size={12} /> Model A: {seg.condition} ({(seg.condition_confidence * 100).toFixed(0)}%)
                      </span>
                    )}
                    
                    <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#93c5fd', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                       Model B: {seg.emotion} ({(seg.emotion_confidence * 100).toFixed(0)}%)
                    </span>
                    
                    {seg.cognitive_distortion?.map(d => (
                      <span key={d} style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', backgroundColor: 'rgba(129, 140, 248, 0.15)', color: '#c7d2fe', border: '1px solid rgba(129, 140, 248, 0.4)' }}>
                        Filter: {d}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Feature Tabs (Only visible after analysis) */}
        {analysisResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
            {/* Custom Tab Navigation */}
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', padding: '8px', gap: '4px' }}>
              <button 
                onClick={() => setActiveTab('arc')}
                style={{ flex: 1, padding: '10px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'arc' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'arc' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <LineChart size={16} /> Emotion Arc
              </button>
              <button 
                onClick={() => setActiveTab('risk')}
                style={{ flex: 1, padding: '10px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'risk' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'risk' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <ShieldAlert size={16} /> Risk Signals
              </button>
              <button 
                onClick={() => setActiveTab('distortions')}
                style={{ flex: 1, padding: '10px 16px', borderRadius: '8px', border: 'none', background: activeTab === 'distortions' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'distortions' ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}
              >
                <Brain size={16} /> Distortions
              </button>
            </div>

            <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              
              {/* TAB 1: EMOTION ARC */}
              {activeTab === 'arc' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 200, marginBottom: '24px' }}>Session Emotion Arc</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontWeight: 300, lineHeight: 1.6 }}>
                    Tracks the progression of emotions detected by Model B across utterances. Downward trends toward negative values indicate negative affect (sadness, fear), while upward trends indicate positive affect (joy, love).
                  </p>
                  <div style={{ width: '100%', height: '350px', marginTop: 'auto', marginBottom: 'auto' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={getEmotionArcData()}>
                        <defs>
                          <linearGradient id="colorEmotion" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="index" stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dy={10} />
                        <YAxis domain={[-1, 1]} ticks={[-1, 0, 1]} stroke="var(--text-secondary)" tick={{fontSize: 12}} axisLine={false} tickLine={false} dx={-10} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}
                          itemStyle={{ color: 'var(--text-primary)', fontWeight: 300 }}
                          labelStyle={{ color: 'var(--text-secondary)' }}
                        />
                        <Area type="monotone" dataKey="value" stroke="var(--accent-primary)" strokeWidth={3} fill="url(#colorEmotion)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* TAB 2: RISK SIGNALS */}
              {activeTab === 'risk' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 200, marginBottom: '24px' }}>Clinical Risk Dashboard</h3>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '32px' }}>
                    <div style={{ padding: '16px', borderRadius: '12px', border: '1px solid rgba(251, 191, 36, 0.3)', backgroundColor: 'rgba(251, 191, 36, 0.05)', textAlign: 'center' }}>
                      <span style={{ color: '#fcd34d', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Low Risk</span>
                      <h4 style={{ fontSize: '2rem', fontWeight: 200, marginTop: '8px' }}>0</h4>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '12px', border: '1px solid rgba(249, 115, 22, 0.3)', backgroundColor: 'rgba(249, 115, 22, 0.05)', textAlign: 'center' }}>
                      <span style={{ color: '#fdba74', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Medium Risk</span>
                      <h4 style={{ fontSize: '2rem', fontWeight: 200, marginTop: '8px' }}>
                        {analysisResult.segments.filter(s => s.condition !== 'Normal').length}
                      </h4>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '12px', border: '1px solid rgba(248, 113, 113, 0.3)', backgroundColor: 'rgba(248, 113, 113, 0.05)', textAlign: 'center' }}>
                      <span style={{ color: '#fca5a5', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>High Risk</span>
                      <h4 style={{ fontSize: '2rem', fontWeight: 200, marginTop: '8px' }}>0</h4>
                    </div>
                  </div>

                  <h4 style={{ fontSize: '1.1rem', fontWeight: 300, marginBottom: '16px', color: 'var(--text-secondary)' }}>Triggering Utterances</h4>
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {analysisResult.segments.filter(s => s.condition !== 'Normal').length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No elevated risk conditions detected in this transcript.</p>
                    ) : (
                      analysisResult.segments.filter(s => s.condition !== 'Normal').map((seg, i) => (
                        <div key={i} style={{ padding: '16px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', gap: '16px' }}>
                          <AlertCircle color="var(--risk-medium)" style={{ marginTop: '2px' }} />
                          <div>
                            <p style={{ fontWeight: 300, lineHeight: 1.6 }}>"{seg.text}"</p>
                            <span style={{ fontSize: '0.8rem', color: '#fdba74', marginTop: '8px', display: 'inline-block' }}>Flagged: {seg.condition} (Conf: {(seg.condition_confidence*100).toFixed(0)}%)</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: COGNITIVE DISTORTIONS */}
              {activeTab === 'distortions' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 200, marginBottom: '24px' }}>Cognitive Distortions</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontWeight: 300, lineHeight: 1.6 }}>
                    Rule-based lexicon scanning combined with Model A confidence signals to identify likely cognitive distortion patterns (e.g. catastrophizing, mind-reading) for CBT alignment.
                  </p>
                  
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {allDistortions.length === 0 ? (
                      <div style={{ textAlign: 'center', marginTop: '40px', color: 'var(--text-muted)' }}>
                        <Brain size={48} strokeWidth={1} style={{ opacity: 0.5, margin: '0 auto 16px' }} />
                        <p>No cognitive distortions detected in this transcript.</p>
                      </div>
                    ) : (
                      allDistortions.map((seg, i) => (
                        <div key={i} style={{ padding: '20px', backgroundColor: 'rgba(129, 140, 248, 0.05)', border: '1px solid rgba(129, 140, 248, 0.2)', borderRadius: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                            {seg.cognitive_distortion.map(d => (
                              <span key={d} style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '4px 10px', borderRadius: '6px', backgroundColor: 'rgba(129, 140, 248, 0.2)', color: '#c7d2fe' }}>
                                {d}
                              </span>
                            ))}
                          </div>
                          <p style={{ fontWeight: 300, lineHeight: 1.6, fontStyle: 'italic', color: 'var(--text-primary)' }}>"{seg.text}"</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
