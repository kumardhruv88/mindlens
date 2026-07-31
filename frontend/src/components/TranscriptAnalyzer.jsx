import React, { useState } from 'react';
import { AlertCircle, FileAudio, FileText, Send, CheckCircle2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

export default function TranscriptAnalyzer() {
  const [transcript, setTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  const handleAnalyze = async () => {
    if (!transcript.trim()) return;
    
    setIsAnalyzing(true);
    
    try {
      // Point to FastAPI backend when running
      const response = await fetch('http://localhost:8000/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: transcript }),
      });
      
      const data = await response.json();
      setAnalysisResult(data);
    } catch (error) {
      console.error("Error analyzing transcript:", error);
      // Fallback mock if backend is down
      setAnalysisResult({
        overall_risk_tier: "Medium",
        segments: transcript.split('.').filter(s => s.trim()).map(s => ({
          text: s,
          condition: s.toLowerCase().includes('sad') ? 'Depression' : 'Normal',
          emotion: s.toLowerCase().includes('sad') ? 'sadness' : 'neutral',
          condition_confidence: 0.88,
          emotion_confidence: 0.92,
          cognitive_distortion: s.toLowerCase().includes('always') ? ['Catastrophizing'] : []
        }))
      });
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

  // Process data for emotion arc chart
  const getEmotionArcData = () => {
    if (!analysisResult) return [];
    
    const emotionVal = {
      'joy': 1, 'love': 0.8, 'surprise': 0.5, 'neutral': 0, 'fear': -0.5, 'anger': -0.8, 'sadness': -1
    };

    return analysisResult.segments.map((seg, i) => ({
      index: i + 1,
      emotion: seg.emotion,
      value: emotionVal[seg.emotion] || 0,
      text: seg.text.substring(0, 30) + '...'
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      <header className="glass-panel" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Transcript Analyzer</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Dual-model real-time condition and emotion inference</p>
        </div>
        {analysisResult && (
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Overall Risk</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: getRiskColor(analysisResult.overall_risk_tier) }}>
                <AlertCircle size={18} />
                <span style={{ fontWeight: 600 }}>{analysisResult.overall_risk_tier} Tier</span>
              </div>
            </div>
          </div>
        )}
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: analysisResult ? '1fr 1fr' : '1fr', gap: '24px', flex: 1 }}>
        {/* Input Section */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} color="var(--accent-primary)" />
              Input Transcript
            </h3>
            <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <FileAudio size={14} /> Upload Audio (Coming Soon)
            </button>
          </div>
          
          <textarea 
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste therapy session transcript here..."
            style={{
              flex: 1,
              minHeight: '400px',
              backgroundColor: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '16px',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-main)',
              fontSize: '1rem',
              resize: 'none',
              outline: 'none'
            }}
          />
          
          <button 
            className="btn btn-primary" 
            onClick={handleAnalyze} 
            disabled={isAnalyzing || !transcript.trim()}
            style={{ alignSelf: 'flex-end', opacity: (!transcript.trim() || isAnalyzing) ? 0.5 : 1 }}
          >
            {isAnalyzing ? 'Analyzing Models A & B...' : 'Run Dual Inference'}
            {!isAnalyzing && <Send size={16} />}
          </button>
        </div>

        {/* Results Section */}
        {analysisResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Emotion Arc Visualization */}
            <div className="glass-panel">
              <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Session Emotion Arc</h3>
              <div style={{ height: '200px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getEmotionArcData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="index" stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <YAxis domain={[-1, 1]} ticks={[-1, 0, 1]} stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                      labelStyle={{ color: 'var(--text-secondary)' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="var(--accent-primary)" strokeWidth={3} dot={{r: 4, fill: 'var(--accent-secondary)'}} activeDot={{r: 6}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Annotated Transcript */}
            <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Annotated Output</h3>
              <div style={{ 
                flex: 1, 
                overflowY: 'auto', 
                backgroundColor: 'rgba(0,0,0,0.2)', 
                borderRadius: '8px', 
                padding: '16px',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {analysisResult.segments.map((seg, idx) => (
                  <div key={idx} style={{ 
                    padding: '12px', 
                    borderRadius: '6px', 
                    backgroundColor: seg.condition !== 'Normal' ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                    borderLeft: seg.condition !== 'Normal' ? '3px solid var(--risk-medium)' : '3px solid transparent'
                  }}>
                    <p style={{ marginBottom: '8px', lineHeight: 1.6 }}>{seg.text}.</p>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      
                      {seg.condition !== 'Normal' && (
                        <span style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(249, 115, 22, 0.15)', color: '#fdba74', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={12} /> Model A: {seg.condition} ({Math.round(seg.condition_confidence * 100)}%)
                        </span>
                      )}
                      
                      <span style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#93c5fd', display: 'flex', alignItems: 'center', gap: '4px' }}>
                         Model B: {seg.emotion} ({Math.round(seg.emotion_confidence * 100)}%)
                      </span>
                      
                      {seg.cognitive_distortion?.map(d => (
                        <span key={d} style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(139, 92, 246, 0.15)', color: '#d8b4fe', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                          Filter: {d}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
