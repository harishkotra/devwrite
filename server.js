import express from 'express';
import cors from 'cors';
import { runAgentLoop } from './agents.js';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Streaming endpoint
app.post('/api/generate', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
        await runAgentLoop(prompt, (data) => {
            // Send data as SSE event
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        });

        res.write('data: {"type": "done"}\n\n');
        res.end();
    } catch (error) {
        console.error('Error in agent loop:', error);
        res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
        res.end();
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
