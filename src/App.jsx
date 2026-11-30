import { useState, useEffect, useRef } from 'react';
import ProgressBar from './components/ProgressBar';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const SAMPLE_TEXT = `Artificial intelligence is rapidly transforming how modern web applications are built. Traditionally, running AI models required expensive cloud servers, API keys, and sending private user data over the internet. With the rise of WebAssembly, WebGPU, and libraries like Transformers.js, developers can now run compact, quantized neural networks directly inside the user's browser. This approach protects user privacy because sensitive documents never leave the local device, eliminates recurring server API costs, and even allows applications to work completely offline once the model is cached.`;

export default function App() {
  const [inputText, setInputText] = useState('');
  const [lengthPreset, setLengthPreset] = useState('medium');
  const [status, setStatus] = useState('idle'); // idle | loading | analyzing | complete | error
  const [progressItems, setProgressItems] = useState([]);
  const [summary, setSummary] = useState('');
  const [sentiment, setSentiment] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // useRef keeps a single persistent reference to the Web Worker across re-renders
  const workerRef = useRef(null);

  useEffect(() => {
    // Initialize the Web Worker when the component mounts
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL('./worker.js', import.meta.url),
        { type: 'module' }
      );
    }

    const onMessageReceived = (e) => {
      const { status: msgStatus, data, summary: resultSummary, sentiment: resultSentiment, error } = e.data;

      if (msgStatus === 'progress') {
        setStatus('loading');
        if (data.status === 'initiate') {
          setProgressItems((prev) => [...prev, data]);
        } else if (data.status === 'progress') {
          setProgressItems((prev) =>
            prev.map((item) =>
              item.file === data.file ? { ...item, progress: data.progress } : item
            )
          );
        } else if (data.status === 'done') {
          setProgressItems((prev) => prev.filter((item) => item.file !== data.file));
        }
      } else if (msgStatus === 'analyzing') {
        setStatus('analyzing');
      } else if (msgStatus === 'complete') {
        setSummary(resultSummary);
        setSentiment(resultSentiment);
        setStatus('complete');
      } else if (msgStatus === 'error') {
        setErrorMsg(error || 'Something went wrong while running the AI model.');
        setStatus('error');
      }
    };

    workerRef.current.addEventListener('message', onMessageReceived);

    // Cleanup listener when component unmounts
    return () => {
      workerRef.current?.removeEventListener('message', onMessageReceived);
    };
  }, []);

  // Handle .txt file upload locally using the browser's FileReader API
  const extractTextFromPDF = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let extractedText = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(' ');
      extractedText += pageText + '\n\n';
    }

    return extractedText.trim();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setErrorMsg('');

    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const pdfText = await extractTextFromPDF(file);
        if (!pdfText) {
          setErrorMsg('No selectable text found in this PDF (it may be a scanned image).');
          setStatus('error');
          return;
        }
        setInputText(pdfText);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => setInputText(event.target.result);
        reader.readAsText(file);
      }
    } catch (err) {
      setErrorMsg('Could not read the uploaded file. Please try another PDF or .txt file.');
      setStatus('error');
    }
  };

  // Trigger the Web Worker
  const handleSummarize = () => {
    if (!inputText.trim() || inputText.trim().split(/\s+/).length < 20) {
      setErrorMsg('Please enter at least 20 words so the AI has enough text to summarize.');
      setStatus('error');
      return;
    }

    setErrorMsg('');
    setSummary('');
    setSentiment(null);
    setCopied(false);
    setStatus('analyzing');

    const lengthConfig = {
      short: { minLength: 15, maxLength: 50 },
      medium: { minLength: 30, maxLength: 100 },
      long: { minLength: 60, maxLength: 160 },
    };

    workerRef.current.postMessage({
      text: inputText,
      ...lengthConfig[lengthPreset],
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const originalWords = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
  const summaryWords = summary.trim() ? summary.trim().split(/\s+/).length : 0;
  const isBusy = status === 'loading' || status === 'analyzing';

  return (
    <div className="bg-light min-vh-100 py-4">
      <div className="container">
        {/* Header */}
        <div className="text-center mb-4">
          <span className="badge bg-success mb-2">100% Private • Runs Locally in Browser</span>
          <h1 className="fw-bold">AI Document Summarizer</h1>
          <p className="text-muted">
            Paste notes or upload a <code>.txt</code> file. Powered by Transformers.js &amp; Web Workers—no data leaves your device.
          </p>
        </div>

        <div className="row g-4">
          {/* Left Column: Input */}
          <div className="col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-body d-flex flex-column">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h5 className="card-title mb-0">Input Document</h5>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setInputText(SAMPLE_TEXT)}
                    disabled={isBusy}
                  >
                    Load Sample Text
                  </button>
                </div>

                <textarea
                  className="form-control mb-3 flex-grow-1"
                  rows="10"
                  placeholder="Paste your meeting notes, article, or document text here..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isBusy}
                />

                <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                  <div>
                    <label className="btn btn-sm btn-outline-primary mb-0">
                      Upload .txt / .pdf
                      <input
                        type="file"
                        accept=".txt,.md,.pdf"
                        hidden
                        onChange={handleFileUpload}
                        disabled={isBusy}
                      />
                    </label>
                    <span className="ms-2 small text-muted">{originalWords} words</span>
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    <label className="small text-muted mb-0">Length:</label>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={lengthPreset}
                      onChange={(e) => setLengthPreset(e.target.value)}
                      disabled={isBusy}
                    >
                      <option value="short">Short</option>
                      <option value="medium">Medium</option>
                      <option value="long">Long</option>
                    </select>
                  </div>
                </div>

                <button
                  className="btn btn-primary w-100 fw-semibold"
                  onClick={handleSummarize}
                  disabled={isBusy || !inputText.trim()}
                >
                  {status === 'loading'
                    ? 'Downloading AI Models (First Run Only)...'
                    : status === 'analyzing'
                    ? 'Summarizing Locally...'
                    : 'Summarize & Analyze Sentiment'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: AI Output */}
          <div className="col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-body d-flex flex-column">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="card-title mb-0">AI Analysis Output</h5>
                  {summary && (
                    <button
                      className="btn btn-sm btn-outline-success"
                      onClick={handleCopy}
                    >
                      {copied ? 'Copied!' : 'Copy Summary'}
                    </button>
                  )}
                </div>

                {/* Live Download Progress Bars */}
                {progressItems.length > 0 && (
                  <div className="alert alert-info py-2">
                    <div className="small fw-semibold mb-2">
                      Caching AI models in your browser (instant on next run):
                    </div>
                    {progressItems.map((item) => (
                      <ProgressBar
                        key={item.file}
                        file={item.file}
                        percentage={item.progress}
                      />
                    ))}
                  </div>
                )}

                {/* Analyzing Spinner */}
                {status === 'analyzing' && progressItems.length === 0 && (
                  <div className="text-center my-auto py-5">
                    <div className="spinner-border text-primary mb-2" role="status" />
                    <p className="text-muted mb-0">Running local neural network in background thread...</p>
                  </div>
                )}

                {/* Error Alert */}
                {status === 'error' && (
                  <div className="alert alert-danger">{errorMsg}</div>
                )}

                {/* Empty State */}
                {status === 'idle' && (
                  <div className="text-center text-muted my-auto py-5">
                    <p className="mb-1">Your summary and sentiment analysis will appear here.</p>
                    <small>Tip: Click <strong>Load Sample Text</strong> to test immediately.</small>
                  </div>
                )}

                {/* Final Results */}
                {status === 'complete' && (
                  <>
                    <div className="p-3 bg-light rounded border mb-3 flex-grow-1">
                      <p className="mb-0" style={{ lineHeight: '1.6' }}>
                        {summary}
                      </p>
                    </div>

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top pt-3">
                      {sentiment && (
                        <div>
                          <span className="small text-muted me-2">Tone:</span>
                          <span
                            className={`badge ${
                              sentiment.label === 'POSITIVE' ? 'bg-success' : 'bg-warning text-dark'
                            }`}
                          >
                            {sentiment.label} ({Math.round(sentiment.score * 100)}%)
                          </span>
                        </div>
                      )}
                      <div className="small text-muted">
                        <strong>{summaryWords}</strong> words (
                        {originalWords > 0
                          ? Math.round((1 - summaryWords / originalWords) * 100)
                          : 0}
                        % shorter)
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}