require('dotenv').config();
const express = require('express');
const AWS = require('aws-sdk');
const awsServerlessExpress = require('aws-serverless-express');
const app = express();
const port = process.env.PORT || 3000;

// Middleware for serving static files and parsing JSON
app.use(express.static('public'));
app.use(express.json());

// Configure AWS Polly
const polly = new AWS.Polly({
    region: process.env.AWS_REGION || 'us-east-1'
});

// Function to chunk text into smaller parts for Polly's character limit
function chunkText(text, maxChars = 2000) {
    const chunks = [];
    let currentChunk = '';
    text.split('. ').forEach(sentence => {
        if (currentChunk.length + sentence.length > maxChars) {
            chunks.push(currentChunk);
            currentChunk = sentence + '. ';
        } else {
            currentChunk += sentence + '. ';
        }
    });
    if (currentChunk) chunks.push(currentChunk);
    return chunks;
}

// Endpoint to fetch available Polly voices
app.get('/voices', async (req, res) => {
    try {
        const data = await polly.describeVoices({ Engine: 'neural' }).promise();
        res.json(data.Voices.map(voice => ({
            id: voice.Id,
            name: voice.Name,
            language: voice.LanguageName
        })));
    } catch (err) {
        console.error('Error fetching voices:', err);
        res.status(500).send('Error fetching voices.');
    }
});

// Endpoint to synthesize speech from text
app.post('/synthesize', async (req, res) => {
    const text = req.body.text;
    const voice = req.body.voice || 'Joanna';
    if (!text) return res.status(400).send('Text required.');
    
    const chunks = chunkText(text);
    const audioStreams = [];
    
    for (const chunk of chunks) {
        const params = {
            OutputFormat: 'mp3',
            Text: chunk,
            VoiceId: voice
        };
        try {
            const data = await polly.synthesizeSpeech(params).promise();
            audioStreams.push(data.AudioStream);
        } catch (err) {
            console.error('Error synthesizing speech:', err);
            return res.status(500).send('Error synthesizing speech.');
        }
    }
    
    const concatenatedAudio = Buffer.concat(audioStreams);
    res.set('Content-Type', 'audio/mpeg');
    res.send(concatenatedAudio);
});

// Create server for AWS Lambda
const server = awsServerlessExpress.createServer(app);

// Export handler for AWS Lambda
exports.handler = (event, context) => awsServerlessExpress.proxy(server, event, context);

// Local development server (runs only when not in AWS Lambda environment)
if (!process.env.AWS_EXECUTION_ENV) {
    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
}

