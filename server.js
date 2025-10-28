const express = require('express');
const multer = require('multer');
const cors = require('cors');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

// Use CORS for all routes
app.use(cors({
  origin: '*',
  methods: 'GET,POST,PUT,DELETE,OPTIONS',
  allowedHeaders: 'Content-Type,Authorization'
}));

// Setup temporary storage for uploaded files
const upload = multer({ dest: 'uploads/' });

// Ensure the uploads and processed directories exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}
if (!fs.existsSync('processed')) {
    fs.mkdirSync('processed');
}

app.post('/process-audio', upload.single('audio'), (req, res) => {
    if (!req.file) {
        return res.status(400).send('No audio file uploaded.');
    }

    let rate = req.body.rate;
    if (!rate) {
        return res.status(400).send('No rate provided.');
    }

    // Sanitize/validate rate
    rate = parseFloat(rate);
    if (Number.isNaN(rate) || !isFinite(rate)) {
        return res.status(400).send('Invalid rate');
    }
    // Acceptable bounds (user-adjustable): prevent extreme values
    if (rate <= 0.1 || rate > 4.0) {
        return res.status(400).send('Rate out of allowed range (0.1 - 4.0)');
    }

    const inputPath = req.file.path;
    const outputFileName = `processed_${Date.now()}.wav`;
    const outputPath = path.join('processed', outputFileName);

    // Use spawn to avoid shell interpolation and reduce injection risk
    const soxArgs = [inputPath, outputPath, 'tempo', String(rate)];
    console.log('Spawning SoX with args:', soxArgs);

    const sox = spawn('sox', soxArgs);

    let stderr = '';
    sox.stderr.on('data', (data) => {
        stderr += data.toString();
    });

    sox.on('error', (err) => {
        console.error('Failed to start SoX process:', err);
        // Cleanup input file
        fs.unlink(inputPath, () => {});
        return res.status(500).send(`Failed to start SoX: ${err.message}`);
    });

    sox.on('close', (code) => {
        // Cleanup the input file immediately
        fs.unlink(inputPath, (err) => {
            if (err) console.error(`Failed to delete input file: ${inputPath}`, err);
        });

        if (code !== 0) {
            console.error(`SoX exited with code ${code}: ${stderr}`);
            return res.status(500).send(`Failed to process audio. SoX error: ${stderr}`);
        }

        console.log(`File processed successfully: ${outputPath}`);

        // Send the processed file for download
        res.download(outputPath, outputFileName, (err) => {
            if (err) {
                console.error('Download Error:', err);
            }
            // Cleanup the processed file after sending it
            fs.unlink(outputPath, (unlinkErr) => {
                if (unlinkErr) console.error(`Failed to delete processed file: ${outputPath}`, unlinkErr);
            });
        });
    });
});

app.listen(port, () => {
    console.log(`Audio processing server listening at http://localhost:${port}`);
});
