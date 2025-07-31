# RedThread Career Intelligence Platform

## Overview

RedThread is a professional full-stack career analysis platform built with React, Express.js, and TypeScript. The application provides comprehensive AI-powered insights across four critical career areas:

1. **Resume Analysis**: Upload resumes (PDF, DOCX, TXT) for AI-powered analysis including ATS compatibility scores, strengths, weaknesses, and improvement suggestions
2. **AI Resume Builder**: Build optimized resumes using intelligent suggestions from 8,500+ professional resume corpus with real-time analysis and optimization
3. **Job Posting Analysis**: Analyze job postings to uncover hidden concerns, missing information, compensation insights, and smart interview questions
4. **Contract Analysis**: Analyze employment contracts and offer letters to identify concerning clauses, jurisdictional implications, and get plain-language explanations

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
- **Provider**: OpenAI GPT-4o model with expert knowledge base + 8,600 resume reference database
- **Enhanced Analysis Engine**: 
  - Reference-based analysis using top-performing resumes by position
  - Real salary benchmarking from market data
  - Success pattern identification from hired candidates
  - Market-driven keyword optimization
- **Resume Analysis Types**: 
  - Overall resume scoring (0-100)
  - Detailed ATS compatibility assessment with technical scoring
  - Job match scoring enhanced with reference templates
  - Strengths and weaknesses identification with industry context
  - Actionable improvement suggestions based on successful examples
  - ATS risk assessment and mitigation
- **Job Analysis Types**:
  - Job quality scoring (0-10) based on transparency and candidate-friendliness
  - Compensation benchmarking by location
  - Red flag identification (missing salary, unrealistic requirements)
  - Smart interview questions generation
  - Positive signals and concerns analysis
- **Contract Analysis Types**:
  - Risk scoring (0-10) for overall contract assessment
  - Concerning clause identification (IP assignment, non-compete, arbitration)
  - Jurisdictional enforceability analysis
  - Plain-language translation of complex legal terms
  - Strategic negotiation questions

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
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Hot Reload**: Vite HMR with Express middleware integration

## Deployment Strategy

### Development Mode
- **Frontend**: Vite dev server with HMR
- **Backend**: tsx for TypeScript execution with auto-reload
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
- July 07, 2025: Enhanced ATS optimization with detailed technical scoring criteria
- July 07, 2025: Integrated expert knowledge base from career development books
- July 07, 2025: **Added Job Analysis module** - Full functionality for analyzing job postings with scoring, compensation benchmarking, and smart questions
- July 08, 2025: **Added Contract Analysis module** - Legal contract analysis with concerning clause detection, jurisdictional assessment, and plain-language explanations
- July 08, 2025: **Added shared layout system** - Header/footer components with navigation, removed duplicate headers across pages
- July 08, 2025: **Contract file upload capability** - Complete file upload support for PDF, Word, and text contract files
- July 14, 2025: **Enhanced AI Analysis System** - Built comprehensive resume database infrastructure to leverage 8,600 real resumes for enhanced AI feedback
- July 14, 2025: **Reference-based Analysis** - AI now uses top-performing resume examples and market data to provide more accurate, data-driven recommendations
- July 14, 2025: **Simplified PDF Viewer** - Fixed browser compatibility issues by replacing complex iframe approach with clean embed-based PDF display for contract analysis
- July 14, 2025: **PDF Annotation System** - Implemented comprehensive PDF highlighting with multi-page annotation positioning, interactive overlays, and scroll-aware annotation placement for contract analysis
- July 14, 2025: **Server-Side PDF Annotation** - Replaced overlay-based annotation system with server-side PDF modification using PDF-lib to directly embed highlights and annotations into PDF files
- July 15, 2025: **Direct PDF Text Highlighting** - Enhanced PDF annotation to use PDF.js text extraction for precise text matching and highlighting of concerning clauses with yellow highlights
- July 26, 2025: **Job Listings & Resume Matching** - Added comprehensive job listings page with AI-powered resume matching functionality and resume selection dropdown
- July 30, 2025: **AI Resume Builder** - Comprehensive resume builder with smart suggestions, real-time analysis, and corpus-based optimization using insights from 8,500+ resumes
- July 31, 2025: **Enhanced Resume Classification System** - Major pivot from AI-powered text analysis to Python-based visual classification system with comprehensive structural analysis including text box counting, page counting, word counting, and ATS header analysis for contact information detection
- July 31, 2025: **O*NET Career Explorer** - Added comprehensive O*NET database integration page with occupation search, skills analysis, task breakdown, and career pathway exploration functionality
- July 31, 2025: **O*NET Research Database** - Created dedicated O*NET Research page with comprehensive database browsing functionality for importing and managing the complete O*NET® 29.3 Database (40+ SQL files) with advanced data browser, pagination, sorting, filtering, and search capabilities

## User Preferences

Preferred communication style: Simple, everyday language.

## O*NET Database Integration

The platform now includes a dedicated O*NET Career Explorer module for integrating occupational data:

### Database Import Recommendations
- **Best Format**: PostgreSQL SQL import (recommended for existing database setup)
- **Alternative Formats**: Excel, CSV, MySQL, SQL Server, Oracle (all supported)
- **Target Tables**: 
  - Occupations (923 total)
  - Skills (35 categories)
  - Tasks (19,000+ detailed tasks)
  - Knowledge Areas (33 categories)
  - Work Activities (41 categories)

### Implementation Status
- ✅ Frontend interface with search, details, skills, and tasks tabs
- ✅ Backend API endpoints with mock data structure
- ✅ Database schema designed for full O*NET integration
- ⏳ Awaiting real O*NET 29.3 database import from user

The system is ready to accept the full O*NET database in any standard format for immediate integration.

### O*NET Research Database Features
- **Database Import**: MySQL to PostgreSQL import system with proper data typing and error handling
- **Advanced Data Browser**: Table overview with pagination, sorting, filtering, and search capabilities  
- **Schema Analysis**: Complete database schema browser with table information and row counts
- **Professional Interface**: Tabbed interface with browsing, schema overview, and analytics sections
- **Real-time Data**: Live database queries with performance optimization for large datasets