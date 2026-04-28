# Transcription App

A Tauri-based desktop transcription application built with React and Transformers.js v4, featuring the Parakeet TDT 0.6B v2 model with WebGPU acceleration.

## Features

- **File Browser**: Load audio and video files for transcription
- **Model Management**: One-click model loading with progress indicators
- **WebGPU Acceleration**: Fast transcription using GPU when available
- **Transcription Display**: Clean, readable output area
- **Export Options**: Copy to clipboard or download as .txt file
- **Statistics**: View processing time, word count, and performance metrics
- **Model Caching**: Models are cached between runs for faster subsequent loads

## Requirements

- Node.js 18+ 
- Rust (for Tauri)
- A modern browser with WebGPU support (Chrome 113+, Edge 113+)
- Compatible GPU with WebGPU drivers

## Installation

### 1. Install Dependencies

```bash
cd transcription-app
npm install
```

### 2. Install Tauri CLI (if not already installed)

```bash
npm install -g @tauri-apps/cli
```

### 3. Development Mode

```bash
npm run tauri dev
```

### 4. Build for Production

```bash
npm run tauri build
```

## Usage

1. **Load Model**: Click "Load Model" to download and initialize the Parakeet TDT 0.6B v2 model. This may take a few minutes on first run.

2. **Select File**: Click "Browse Files" to select an audio or video file. Supported formats include:
   - Audio: MP3, WAV, OGG, FLAC, M4A
   - Video: MP4, WebM, AVI, MOV

3. **Transcribe**: Click "Start Transcription" to begin processing. Progress will be displayed in real-time.

4. **Export Results**: 
   - Click "Copy to Clipboard" to copy the transcription
   - Click "Download .txt" to save as a text file

## Model Information

- **Model**: Parakeet TDT 0.6B v2
- **Provider**: ONNX Community
- **Quantization**: INT8 quantized for faster inference
- **Device**: WebGPU (falls back to WASM if unavailable)
- **Cache Location**: Browser cache (automatically managed)

## Architecture

- **Frontend**: React + Vite
- **Backend**: Tauri (Rust)
- **ML Runtime**: Transformers.js with ONNX Runtime Web
- **Audio Processing**: Web Audio API

## Configuration

### Bundling Models

To bundle models with the application build, place model files in `src-tauri/models/` and update the configuration in `App.jsx`:

```javascript
env.allowLocalModels = true;
env.localModelPath = '../models';
```

### Custom Model Settings

Modify the `MODEL_ID` constant in `src/App.jsx` to use different models:

```javascript
const MODEL_ID = 'onnx-community/parakeet-tdt-0.6b-v2';
```

## Troubleshooting

### WebGPU Not Available

If WebGPU is not available, the app will fall back to CPU inference. Ensure:
- You're using Chrome 113+ or Edge 113+
- Your GPU drivers are up to date
- WebGPU is enabled in browser flags

### Model Loading Fails

- Check your internet connection
- Clear browser cache and try again
- Ensure sufficient disk space (~500MB for model)

### Audio File Not Supported

- Verify the file format is supported
- Try converting to WAV or MP3
- Check file permissions

## Performance Tips

- Use shorter audio files for faster transcription
- WebGPU provides 5-10x speedup over CPU
- Quantized models load faster with minimal quality loss
- Close other GPU-intensive applications during transcription

## License

MIT License

## Credits

- [Parakeet TDT](https://huggingface.co/onnx-community/parakeet-tdt-0.6b-v2) by RhymeLab
- [Transformers.js](https://huggingface.co/docs/transformers.js) by Hugging Face
- [Tauri](https://tauri.app/) for the desktop framework
