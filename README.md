# Privacy-First In-Browser AI Document Summarizer

A 100% client-side AI web application that summarizes documents and analyzes sentiment directly inside the browser—with zero backend servers, zero API keys, and complete data privacy.

**Live Demo:** https://ai-pdf-summarizer-pro.netlify.app/

## Key Features
- **100% Local AI Inference:** Runs 8-bit quantized ONNX models (`distilbart-cnn-6-6` & `distilbert-sst-2`) in the browser via WebAssembly/WebGPU using `@huggingface/transformers`.
- **Non-Blocking UI:** Offloads model initialization and text inference to a dedicated background **Web Worker** using the **Singleton pattern**.
- **Real-Time Caching Progress:** Displays per-file download progress bars on the first visit and caches models locally for instant offline reuse.
- **Document Ingestion & Metrics:** Supports pasting text or uploading local `.txt`/`.md`/`.pdf` files, adjustable summary lengths, tone/sentiment scoring, and word-count reduction metrics.

## Tech Stack
- **Frontend:** React.js (Vite), Bootstrap 5, JavaScript (ES6+)
- **AI & Browser APIs:** Transformers.js (`@huggingface/transformers`), Web Workers, FileReader API, Cache API

## Run Locally
```bash
git clone [https://github.com/](https://github.com/)<your-username>/ai-doc-summarizer.git
cd ai-doc-summarizer
npm install
npm run dev
