# RedThread Resume Analysis

An AI-powered resume analysis tool that provides intelligent insights on resume strengths, weaknesses, ATS compatibility, and actionable improvements.

## Features

- **Resume Upload**: Support for PDF, DOCX, and TXT files
- **AI Analysis**: GPT-4o powered analysis with detailed feedback
- **ATS Compatibility**: Scoring and risk assessment for Applicant Tracking Systems
- **Actionable Insights**: Specific recommendations with impact ratings
- **Clean Interface**: Modern, responsive design with analysis history

## Tech Stack

- **Frontend**: React + TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Node.js + Express, TypeScript
- **AI**: OpenAI GPT-4o API
- **File Processing**: pdf-parse, mammoth (for DOCX)
- **Storage**: In-memory (configurable for database)

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- OpenAI API key with active billing

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set environment variables:
   ```bash
   export OPENAI_API_KEY="your-openai-api-key"
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

5. Open http://localhost:3000

### Production Build

**Pre-build checklist:**
- Remove any development scripts from `client/index.html`
- Set `NODE_ENV=production`

Option 1 - Standard build:
```bash
npm run build
npm start
```

Option 2 - Standalone build (no platform dependencies):
```bash
npx tsx build.standalone.ts
npm start
```

## Environment Variables

- `OPENAI_API_KEY` - Required: Your OpenAI API key
- `NODE_ENV` - Set to "production" for production builds
- `PORT` - Server port (default: 3000)

## Project Structure

```
├── client/          # React frontend
├── server/          # Express backend
├── shared/          # Shared types and schemas
├── dist/           # Production build output
└── package.json    # Dependencies and scripts
```

## API Endpoints

- `POST /api/analyze-resume` - Upload and analyze resume
- `GET /api/analyses/recent` - Get recent analyses
- `GET /api/analyses/:id` - Get specific analysis

## File Upload Limits

- Max file size: 10MB
- Supported formats: PDF, DOCX, TXT
- Files are processed and deleted after analysis