import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import path from 'path';
import { chat } from './bedrock';
import { loadMarketData } from './dataLoader';
import { fetchMarketoActivities } from './marketoFetcher';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health / data check: ensure file loads
app.get('/api/health', (_req, res) => {
  try {
    const data = loadMarketData();
    res.json({
      ok: true,
      activityCount: data.length,
      uniqueLeads: new Set(data.map((a) => a.leadId)).size,
    });
  } catch (e) {
    res.status(500).json({
      ok: false,
      error: (e as Error).message,
    });
  }
});

// Chat: send a question, get AI response based on market data
app.post('/api/chat', async (req, res) => {
  const { question } = req.body;
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "question" in body.' });
  }

  try {
    const q = question.trim();
    let contextData: any[] | undefined;

    // Predefined questions map
    const questionMap: Record<string, number[]> = {
      "Which campaign/program(s) influenced this lead most recently?": [155, 47, 104, 123, 113, 152],
      "Was a specific smart campaign triggered for this lead? If yes when and why?": [155, 47, 6, 38],
      "Which web pages did the lead view most before converting?": [1, 3, 158, 169, 2]
    };

    if (questionMap[q]) {
      console.log(`Predefined question detected. Fetching Marketo activities for IDs: ${questionMap[q]}`);
      try {
        contextData = await fetchMarketoActivities(questionMap[q]);
        console.log(`Fetched ${contextData.length} activities.`);
      } catch (err) {
        console.error("Failed to fetch Marketo activities:", err);
        // Fallback to default data or return error?
        // We'll proceed with default data if fetch fails, or maybe we should tell the user.
        // For now, let's just log and maybe fallback to loaded data (which happens if contextData is undefined)
      }
    }

    const answer = await chat(q, contextData);
    res.json({ answer });
  } catch (e) {
    console.error('Chat error:', e);
    res.status(500).json({
      error: (e as Error).message || 'Failed to get response from AI.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  try {
    loadMarketData();
    console.log('Data file loaded successfully.');
  } catch (e) {
    console.warn('Data file not loaded. Set DATA_FILE_PATH. Error:', (e as Error).message);
  }
});
