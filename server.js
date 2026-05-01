const express = require('express');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const gTTS = require('gtts');

const app = express();
const upload = multer({ dest: 'uploads/' });

// --- YOUR API KEY ---
const genAI = new GoogleGenerativeAI("AIzaSyCh7RbtQA4YOHXCX5W-yNZ0xGCyts-AGbA");

app.use(express.json());

app.post('/process-audio', upload.single('audio'), async (req, res) => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        
        const audioBuffer = fs.readFileSync(req.file.path);
        const part = {
            inlineData: {
                data: audioBuffer.toString("base64"),
                mimeType: "audio/wav" 
            }
        };

        // --- IDENTITY SETTINGS ---
        const prompt = "You are NexaBOT, a loyal and high-tech AI robot. You were created and programmed by Dhrubaraj Karmakar. When asked who you are or who made you, always credit Dhrubaraj. Keep your responses under 15 words and be slightly witty.";
        
        const result = await model.generateContent([prompt, part]);
        const responseText = result.response.text();

        const gtts = new gTTS(responseText, 'en');
        const speechPath = path.join(__dirname, 'response.mp3');

        // Delete old file to save space
        if (fs.existsSync(speechPath)) fs.unlinkSync(speechPath);

        gtts.save(speechPath, function (err) {
            if (err) return res.status(500).send("TTS Error");
            console.log("Nexa says: " + responseText);
            // We send 'OK' so the ESP32 knows the file is ready to stream
            res.send("OK"); 
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Error");
    }
});

// Route for the ESP32 to play the audio
app.get('/response.mp3', (req, res) => {
    res.sendFile(path.join(__dirname, 'response.mp3'));
});

app.get('/', (req, res) => res.send("NexaBOT Brain is Online!"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server active on port ${PORT}`));
