# Resume Analysis Application

## Overview

This is a full-stack resume analysis application built with React, Express.js, and TypeScript. The application allows users to upload resumes in various formats (PDF, DOCX, TXT) and receive AI-powered analysis including ATS compatibility scores, strengths, weaknesses, and improvement suggestions.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Build Tool**: Vite for development and production builds
- **UI Library**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom design tokens
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon serverless PostgreSQL
- **File Upload**: Multer middleware for handling multipart/form-data
- **Session Management**: PostgreSQL session store (connect-pg-simple)

### Key Components

#### Database Schema
- **Users Table**: Basic user authentication (id, username, password)
- **Resume Analyses Table**: Stores analysis results including:
  - File metadata (filename, original text)
  - Scoring metrics (overall, ATS, match scores)
  - Analysis results (strengths, weaknesses, improvements)
  - ATS-specific data (risks, mitigation strategies)
  - Timestamps for tracking

#### File Processing Pipeline
1. **File Upload**: Multer handles file uploads with validation
2. **File Parsing**: Support for PDF, DOCX, and TXT formats
3. **AI Analysis**: OpenAI GPT-4o integration for resume analysis
4. **Data Storage**: Structured analysis results stored in PostgreSQL

#### AI Integration
- **Provider**: OpenAI GPT-4o model
- **Analysis Types**: 
  - Overall resume scoring (0-100)
  - ATS compatibility assessment
  - Job match scoring
  - Strengths and weaknesses identification
  - Actionable improvement suggestions
  - ATS risk assessment and mitigation

## Data Flow

1. **Upload Flow**:
   - User uploads resume file through drag-and-drop interface
   - File validation (type, size) performed client-side and server-side
   - File parsed to extract text content
   - Text sent to OpenAI for analysis
   - Analysis results stored in database
   - Results displayed to user with interactive UI

2. **Analysis Display**:
   - Real-time scoring visualization with progress bars
   - Categorized feedback (strengths, weaknesses, improvements)
   - Impact-based improvement suggestions (High/Medium/Low)
   - ATS-specific recommendations

3. **History Management**:
   - Recent analyses displayed in sidebar
   - Persistent storage of all analysis results
   - Easy access to previous analyses

## External Dependencies

### Core Technologies
- **Database**: Neon PostgreSQL (serverless)
- **AI Service**: OpenAI GPT-4o API
- **File Processing**: pdf-parse, mammoth (DOCX parsing)
- **UI Components**: Radix UI primitives
- **Development**: Modern development tooling and error handling

### Development Environment
- **Development Tools**: Vite for fast development builds
- **Error Handling**: Runtime error modal overlay
- **Hot Reload**: Vite HMR with Express middleware integration

## Deployment Strategy

### Development Mode
- **Frontend**: Vite dev server with HMR
- **Backend**: tsx for TypeScript execution with nodemon-like behavior
- **Database**: Drizzle Kit for schema management and migrations
- **Integration**: Vite middleware integration with Express

### Production Build
- **Frontend**: Vite build to `dist/public`
- **Backend**: esbuild bundling to `dist/index.js`
- **Deployment**: Single Node.js process serving both static assets and API
- **Database**: Drizzle migrations applied via `db:push` command

### Architecture Decisions

1. **Monorepo Structure**: Shared types and schemas between client and server
2. **File Storage**: Temporary uploads folder with cleanup (no persistent file storage)
3. **Session Management**: PostgreSQL-based sessions for scalability
4. **Error Handling**: Comprehensive error boundaries and user feedback
5. **Type Safety**: Full TypeScript coverage with shared schemas via Drizzle-Zod

## Changelog

- July 06, 2025: Initial setup and platform cleanup
- July 06, 2025: Removed platform-specific references for clean deployment

## User Preferences

Preferred communication style: Simple, everyday language.