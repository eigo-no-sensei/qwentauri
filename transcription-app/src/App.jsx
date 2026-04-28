import { useState, useRef } from 'react';

const MODEL_ID = 'onnx-community/parakeet-tdt-0.6b-v2';

function App() {
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState({ progress: 0, text: '' });
  const [modelStatus, setModelStatus] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [transcribing, setTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  
  const transcriberRef = useRef(null);
  const audioContextRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load the Parakeet model using Transformers.js
  const loadModel = async () => {
    setLoadingModel(true);
    setModelStatus('');
    setError('');
    
    try {
      // Dynamic import of transformers.js
      const { pipeline, env } = await import('@xenova/transformers');
      
      // Configure for local mode and WebGPU if available
      env.allowLocalModels = true;
      env.useBrowserCache = true;
      
      setLoadingProgress({ progress: 10, text: 'Initializing model...' });
      
      // Create the transcription pipeline
      const transcriber = await pipeline('automatic-speech-recognition', MODEL_ID, {
        device: 'webgpu',
        progress_callback: (data) => {
          if (data.status === 'progress') {
            const percent = Math.round(data.progress * 90) + 10;
            setLoadingProgress({ 
              progress: percent, 
              text: `Downloading: ${data.file || 'model'} (${percent}%)` 
            });
          }
        },
        quantized: true,
      });
      
      transcriberRef.current = transcriber;
      setModelLoaded(true);
      setModelStatus(`Model loaded successfully! Using WebGPU acceleration.`);
      setLoadingProgress({ progress: 100, text: 'Complete!' });
    } catch (err) {
      console.error('Error loading model:', err);
      setError(`Failed to load model: ${err.message}`);
      setModelStatus('');
    } finally {
      setLoadingModel(false);
    }
  };

  // Handle file selection from input
  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setSelectedFileName(file.name);
      setTranscription('');
      setStats(null);
      setError('');
    }
  };

  // Trigger file input click
  const browseFiles = () => {
    fileInputRef.current?.click();
  };

  // Decode audio file to raw PCM
  const decodeAudioFile = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    }
    
    const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
    
    // Convert to mono if stereo
    let audioData = audioBuffer.getChannelData(0);
    if (audioBuffer.numberOfChannels > 1) {
      const channel1 = audioBuffer.getChannelData(1);
      const mixed = new Float32Array(audioData.length);
      for (let i = 0; i < audioData.length; i++) {
        mixed[i] = (audioData[i] + channel1[i]) / 2;
      }
      audioData = mixed;
    }
    
    return audioData;
  };

  // Transcribe the selected file
  const transcribeFile = async () => {
    if (!selectedFile || !transcriberRef.current) return;
    
    setTranscribing(true);
    setError('');
    setTranscription('');
    setStats(null);
    
    try {
      const startTime = performance.now();
      
      // Decode audio file
      setLoadingProgress({ progress: 10, text: 'Decoding audio file...' });
      const audioData = await decodeAudioFile(selectedFile);
      
      setLoadingProgress({ progress: 30, text: 'Transcribing with Parakeet v2...' });
      
      // Run transcription
      const result = await transcriberRef.current(audioData, {
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: true,
      });
      
      const endTime = performance.now();
      const duration = ((endTime - startTime) / 1000).toFixed(2);
      
      // Format transcription text
      let text = '';
      if (result.chunks) {
        text = result.chunks.map(chunk => chunk.text).join(' ');
      } else {
        text = result.text || '';
      }
      
      setTranscription(text);
      
      // Calculate stats
      const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;
      const audioDuration = audioData.length / 16000; // Assuming 16kHz sample rate
      
      setStats({
        duration: duration,
        audioLength: audioDuration.toFixed(2),
        wordCount: wordCount,
        wordsPerSecond: (wordCount / parseFloat(duration)).toFixed(2),
        rtFactor: (parseFloat(duration) / audioDuration).toFixed(2)
      });
      
      setLoadingProgress({ progress: 100, text: 'Transcription complete!' });
    } catch (err) {
      console.error('Error transcribing:', err);
      setError(`Transcription failed: ${err.message}`);
    } finally {
      setTranscribing(false);
    }
  };

  // Copy transcription to clipboard
  const copyToClipboard = async () => {
    if (!transcription) return;
    
    try {
      await navigator.clipboard.writeText(transcription);
      alert('Copied to clipboard!');
    } catch (err) {
      console.error('Error copying to clipboard:', err);
      setError(`Failed to copy: ${err.message}`);
    }
  };

  // Download transcription as text file
  const downloadTranscription = () => {
    if (!transcription) return;
    
    try {
      const blob = new Blob([transcription], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transcription.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading:', err);
      setError(`Failed to download: ${err.message}`);
    }
  };

  return (
    <div className="app-container">
      <h1>🎙️ Transcription App</h1>
      
      {/* Model Loading Section */}
      <div className="section">
        <div className="section-title">Model Management</div>
        
        {!modelLoaded ? (
          <>
            <button 
              className="button" 
              onClick={loadModel}
              disabled={loadingModel}
            >
              {loadingModel && <span className="loading-spinner"></span>}
              {loadingModel ? 'Loading...' : 'Load Model'}
            </button>
            
            {loadingModel && (
              <div className="status-message status-loading">
                <div>{loadingProgress.text}</div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${loadingProgress.progress}%` }}
                  ></div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="status-message status-success">
            ✓ {modelStatus}
          </div>
        )}
        
        <div className="model-info">
          Model: Parakeet TDT 0.6B v2 (ONNX) • WebGPU accelerated
        </div>
      </div>

      {/* File Selection Section */}
      <div className="section">
        <div className="section-title">Select Audio/Video File</div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        
        <button 
          className="button button-secondary"
          onClick={browseFiles}
        >
          📁 Browse Files
        </button>

        {selectedFileName && (
          <div style={{ marginTop: '1rem', color: '#666' }}>
            Selected: <strong>{selectedFileName}</strong>
          </div>
        )}
        
        {error && (
          <div className="status-message status-error">
            ⚠ {error}
          </div>
        )}
      </div>

      {/* Transcription Controls */}
      <div className="section">
        <div className="section-title">Transcription</div>
        
        <button 
          className="button" 
          onClick={transcribeFile}
          disabled={!selectedFile || !modelLoaded || transcribing}
        >
          {transcribing && <span className="loading-spinner"></span>}
          {transcribing ? 'Transcribing...' : 'Start Transcription'}
        </button>
        
        {transcribing && (
          <div className="status-message status-loading">
            <div>{loadingProgress.text}</div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${loadingProgress.progress}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      {/* Transcription Output */}
      <div className="section">
        <div className="section-title">Transcription Result</div>
        
        <div className="transcription-area">
          {transcription ? (
            transcription
          ) : (
            <div className="transcription-placeholder">
              {transcribing 
                ? 'Processing audio...' 
                : 'Transcription will appear here'}
            </div>
          )}
        </div>
        
        {transcription && (
          <div className="action-buttons">
            <button 
              className="button button-secondary"
              onClick={copyToClipboard}
            >
              📋 Copy to Clipboard
            </button>
            <button 
              className="button button-success"
              onClick={downloadTranscription}
            >
              💾 Download .txt
            </button>
          </div>
        )}
      </div>

      {/* Statistics */}
      {stats && (
        <div className="section">
          <div className="section-title">Transcription Statistics</div>
          
          <div className="stats-container">
            <div className="stat-box">
              <div className="stat-label">Processing Time</div>
              <div className="stat-value">{stats.duration}s</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Audio Duration</div>
              <div className="stat-value">{stats.audioLength}s</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Word Count</div>
              <div className="stat-value">{stats.wordCount}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Words/Second</div>
              <div className="stat-value">{stats.wordsPerSecond}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Real-time Factor</div>
              <div className="stat-value">{stats.rtFactor}x</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
