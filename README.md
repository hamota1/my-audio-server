Server notes - SoX audio processing

This small Express server receives an uploaded audio file and runs SoX to change tempo while preserving pitch.

Prerequisites
- Node.js (LTS)
- SoX installed and available on PATH

Installing SoX on Windows
1. Download the SoX Windows binaries (for example from: http://sox.sourceforge.net/)
2. Extract and add the folder containing `sox.exe` to your PATH, or install via Chocolatey:
   - choco install sox.portable
3. Verify by running in PowerShell:

```powershell
sox --version
```

Notes about deploying (Railway / other)
- Railway and other hosts may not include SoX by default. You must ensure the SoX binary is installed in the container/build. For Docker-based deployment, install SoX in the Dockerfile.
- For security, the server validates the `rate` parameter (must be a number within allowed bounds).

Running locally
```powershell
cd server
npm install
npm start
```

The endpoint: POST /process-audio
- Field `audio`: file (wav) - matched by multer single('audio')
- Field `rate`: tempo multiplier (e.g. 1.2)

The server returns a downloadable WAV file produced by SoX.
