# SmartCheck — Smart Attendance

SmartCheck is a modern web app for smart student attendance and academic insights. It supports QR/GPS check-in, face recognition, and an AI assistant that helps students track attendance, assignments, and schedules.

## Features
- QR, GPS and face verification workflow for attendance
- Real-time dashboard with attendance stats and recent activity
- Assignments, timetable, and AI assistant (rule-based with optional cloud fallback)
- Responsive UI built with Tailwind CSS and shadcn/ui
- Production-ready Vite + React + TypeScript setup

## Tech Stack
- React 18, TypeScript
- Vite 5
- Tailwind CSS, shadcn/ui, Radix primitives
- Firebase (Auth, Firestore, Cloud Functions – optional)

## Getting Started

Prerequisites: Node.js 18+ and npm.

```bash
# 1) Clone
git clone <YOUR_REPO_URL>
cd FinalApp

# 2) Install
npm install

# 3) Configure environment
cp .env.example .env
# Fill in your Firebase project values (or keep VITE_USE_MOCK=true for local demo data)

# 4) Run
npm run dev

# 5) Build / Preview
npm run build
npm run preview
```

## Environment Variables
Copy `.env.example` to `.env` and fill in values:

```
VITE_FIREBASE_API_KEY=YOUR_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_DOMAIN
VITE_FIREBASE_DATABASE_URL=YOUR_DB_URL
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT
VITE_FIREBASE_STORAGE_BUCKET=YOUR_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER
VITE_FIREBASE_APP_ID=YOUR_APP_ID
VITE_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT
# Optional region for Cloud Functions
VITE_FIREBASE_FUNCTIONS_REGION=YOUR_REGION

# Local mock data toggle (true/false)
VITE_USE_MOCK=true
```

## Project Structure
```
src/
  components/      # Reusable UI components
  pages/           # Application pages/views
  services/        # Data access (Firebase, APIs, mocks)
  hooks/           # Reusable hooks
  integrations/    # Firebase client initialization
  lib/             # Face/GPS helpers
public/            # Static files
```

## Usage
- Sign up or sign in on the landing page (SmartCheck).
- Student dashboard shows quick stats, attendance records, assignments, timetable and AI assistant.
- Verify attendance: Face → GPS → QR.

## Deployment
The project uses standard Vite scripts and environment variables compatible with platforms like Vercel/Netlify/Render.
- Ensure your `.env` is configured in the platform settings.
- Build command: `npm run build`
- Output directory: `dist`

## Contributing (optional)
Pull requests are welcome. Please open an issue first to discuss what you’d like to change.

## License (optional)
MIT
