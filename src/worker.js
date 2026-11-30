import { pipeline } from '@huggingface/transformers';

// Singleton pattern: ensures each AI model is loaded ONLY ONCE into memory
class AIPipeline {
  static summarizer = null;
  static sentiment = null;

  static async getSummarizer(progress_callback = null) {
    if (this.summarizer === null) {
      this.summarizer = await pipeline(
        'summarization',
        'Xenova/distilbart-cnn-6-6',
        { dtype: 'q8', progress_callback }
      );
    }
    return this.summarizer;
  }

  static async getSentiment(progress_callback = null) {
    if (this.sentiment === null) {
      this.sentiment = await pipeline(
        'sentiment-analysis',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
        { dtype: 'q8', progress_callback }
      );
    }
    return this.sentiment;
  }
}

// Listen for messages sent from React (App.jsx)
self.addEventListener('message', async (event) => {
  const { text, maxLength, minLength } = event.data;

  try {
    // 1. Load the Summarization model (and send live download % to React)
    const summarizer = await AIPipeline.getSummarizer((progress) => {
      self.postMessage({ status: 'progress', data: progress });
    });

    // 2. Load the Sentiment Analysis model
    const sentimentAnalyzer = await AIPipeline.getSentiment((progress) => {
      self.postMessage({ status: 'progress', data: progress });
    });

    // Tell React that models are ready and AI is now thinking
    self.postMessage({ status: 'analyzing' });

    // 3. Run both AI models locally in the browser
    const summaryResult = await summarizer(text, {
      max_new_tokens: maxLength || 100,
      min_length: minLength || 25,
    });

    const sentimentResult = await sentimentAnalyzer(text);

    // 4. Send final results back to React
    self.postMessage({
      status: 'complete',
      summary: summaryResult[0].summary_text,
      sentiment: sentimentResult[0], // { label: 'POSITIVE', score: 0.99 }
    });
  } catch (error) {
    self.postMessage({
      status: 'error',
      error: error.message,
    });
  }
});