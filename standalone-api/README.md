# RedThread Career Intelligence API

A comprehensive standalone API service for AI-powered career analysis, extracted from the RedThread platform. This API provides professional resume analysis, job posting evaluation, and employment contract review capabilities.

## 🚀 Features

### Core Analysis Endpoints
- **Resume Analysis** - AI-powered resume scoring with ATS optimization
- **Job Posting Analysis** - Evaluate job postings for transparency and red flags
- **Contract Analysis** - Analyze employment contracts for concerning clauses
- **File Processing** - Support for PDF, DOCX, TXT, and CSV files

### AI-Powered Intelligence
- **OpenAI GPT-4o Integration** - Latest AI model for comprehensive analysis
- **Expert Knowledge Base** - Built on career development frameworks from industry experts
- **ATS Optimization** - 2024 ATS scoring standards and compatibility analysis
- **Legal Contract Review** - Employment law expertise for contract analysis

### Production-Ready Features
- **Database Support** - PostgreSQL with Drizzle ORM
- **Memory Fallback** - Works without database for development
- **File Upload Handling** - Secure file processing with validation
- **CORS Support** - Configurable cross-origin resource sharing
- **Comprehensive Logging** - Request/response logging and error handling
- **Health Checks** - Built-in health monitoring endpoints

## 📋 API Endpoints

### Health & Documentation
- `GET /health` - Health check endpoint
- `GET /api` - Interactive API documentation

### Resume Analysis
- `GET /api/analyses/recent` - Get recent resume analyses
- `GET /api/analyses/:id` - Get specific analysis by ID
- `POST /api/analyze-resume` - Upload and analyze resume files

### Job Analysis
- `POST /api/analyze-job` - Analyze job posting text

### Contract Analysis
- `POST /api/analyze-contract` - Analyze contract text
- `POST /api/analyze-contract-file` - Upload and analyze contract files
- `POST /api/convert-and-analyze-contract` - Create annotated PDF with analysis

### Data Processing
- `POST /api/process-csv` - Process CSV files for bulk resume data
- `GET /api/resume-stats` - Get resume database statistics
- `GET /api/reference-data/:position` - Get position reference data

### File Serving
- `GET /uploads/*` - Serve uploaded and generated files

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- PostgreSQL database (optional - uses memory storage as fallback)
- OpenAI API key

### Quick Start

1. **Clone/Copy the API folder:**
   ```bash
   cd standalone-api
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment setup:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup (optional):**
   ```bash
   # If using PostgreSQL database
   npm run db:push
   ```

5. **Start development server:**
   ```bash
   npm run dev
   ```

6. **Test the API:**
   ```bash
   curl http://localhost:5000/health
   ```

### Environment Variables

Required variables in `.env`:

```bash
# Essential Configuration
DATABASE_URL=postgresql://user:pass@host:port/db  # Optional - uses memory storage if not provided
OPENAI_API_KEY=your_openai_api_key_here          # Required for AI analysis

# Server Configuration  
PORT=5000                                         # Default port
NODE_ENV=development                             # Environment mode

# Optional Configuration
ALLOWED_ORIGINS=http://localhost:3000            # CORS origins
MAX_FILE_SIZE=10485760                           # 10MB file upload limit
```

### Getting OpenAI API Key
1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create an account or sign in
3. Generate a new API key
4. Add it to your `.env` file as `OPENAI_API_KEY`

### Database Setup (Optional)

The API works with or without a database:

**With PostgreSQL:**
- Stores analysis history
- Supports user management
- Full feature set

**Without Database (Memory Storage):**
- Temporary in-memory storage
- No persistence between restarts
- Good for testing and development

To set up PostgreSQL:
1. Create a PostgreSQL database
2. Set `DATABASE_URL` in `.env`
3. Run `npm run db:push` to create tables

## 🚢 Production Deployment

### Build for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Deployment Options

#### 1. Replit Autoscale Deployment (Recommended)

1. **Prepare for deployment:**
   ```bash
   # Ensure all dependencies are installed
   npm install
   
   # Test the build process
   npm run build
   ```

2. **Deploy on Replit:**
   - Click "Deploy" button in Replit
   - Choose "Autoscale" deployment
   - Configure resources (1vCPU, 2 GiB RAM recommended)
   - Set run command: `npm start`
   - Add environment variables in deployment settings

3. **Autoscale Benefits:**
   - Scales to zero when idle (cost-effective)
   - Automatic scaling based on traffic
   - Built-in load balancing
   - HTTPS/SSL certificates included

#### 2. Traditional Server Deployment

```bash
# On your server
git clone [your-repo]
cd standalone-api
npm install
npm run build

# Set up environment variables
echo "DATABASE_URL=..." > .env
echo "OPENAI_API_KEY=..." >> .env

# Start with PM2 or similar process manager
npm start
```

#### 3. Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t redthread-api .
docker run -p 5000:5000 --env-file .env redthread-api
```

### Production Configuration

#### Environment Variables for Production:
```bash
NODE_ENV=production
DATABASE_URL=your_production_database_url
OPENAI_API_KEY=your_production_openai_key
PORT=5000
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

#### Security Considerations:
- Use HTTPS in production
- Implement rate limiting (consider adding express-rate-limit)
- Add API key authentication for production use
- Configure proper CORS origins
- Set up monitoring and logging
- Regular security updates

## 🧪 Testing the API

### Basic Health Check
```bash
curl http://localhost:5000/health
```

### API Documentation
```bash
curl http://localhost:5000/api
```

### Resume Analysis Example
```bash
curl -X POST http://localhost:5000/api/analyze-resume \
  -F "resume=@path/to/resume.pdf" \
  -F "targetJob=Software Engineer"
```

### Job Analysis Example
```bash
curl -X POST http://localhost:5000/api/analyze-job \
  -H "Content-Type: application/json" \
  -d '{
    "jobPost": "Senior Software Engineer position...",
    "location": "San Francisco, CA"
  }'
```

### Contract Analysis Example
```bash
curl -X POST http://localhost:5000/api/analyze-contract \
  -H "Content-Type: application/json" \
  -d '{
    "contractText": "Employment agreement terms...",
    "jurisdiction": "California"
  }'
```

## 📖 API Usage Examples

### JavaScript/TypeScript Client

```typescript
// Resume analysis
const formData = new FormData();
formData.append('resume', file);
formData.append('targetJob', 'Software Engineer');

const response = await fetch('http://localhost:5000/api/analyze-resume', {
  method: 'POST',
  body: formData
});

const analysis = await response.json();
console.log('Resume Analysis:', analysis);
```

### Python Client

```python
import requests

# Job analysis
response = requests.post('http://localhost:5000/api/analyze-job', json={
    'jobPost': 'Software Engineer position with 5+ years experience...',
    'location': 'New York, NY'
})

analysis = response.json()
print('Job Analysis:', analysis)
```

### cURL Examples

```bash
# Get recent analyses
curl http://localhost:5000/api/analyses/recent

# Upload contract file
curl -X POST http://localhost:5000/api/analyze-contract-file \
  -F "file=@contract.pdf" \
  -F "jurisdiction=California"
```

## 🔧 Configuration Options

### File Upload Configuration
- Maximum file size: 10MB (configurable via MAX_FILE_SIZE)
- Supported formats: PDF, DOCX, TXT, CSV
- Files stored temporarily in `uploads/` directory
- Automatic cleanup after processing

### CORS Configuration
- Configure allowed origins via ALLOWED_ORIGINS environment variable
- Comma-separated list: `https://app.com,https://admin.app.com`
- Defaults to allow all origins (`*`) if not specified

### Database Configuration
- Supports PostgreSQL via DATABASE_URL
- Automatic fallback to memory storage
- Database tables created automatically via Drizzle ORM
- Optional database migrations with `npm run db:push`

## 🚨 Production Considerations

### Scaling
- **Autoscale Deployment**: Recommended for variable traffic
- **Load Balancing**: Multiple instances behind load balancer
- **Database**: PostgreSQL with connection pooling
- **File Storage**: Consider AWS S3 for file uploads in production

### Monitoring
- Health checks at `/health`
- Request logging enabled by default
- Error tracking and reporting
- Performance monitoring recommended

### Security
- **API Keys**: Implement API key authentication for production
- **Rate Limiting**: Add rate limiting middleware
- **Input Validation**: File type and size validation included
- **CORS**: Configure specific origins for production
- **HTTPS**: Always use HTTPS in production

### Performance
- **Caching**: Consider Redis for caching analysis results
- **Background Jobs**: Process large files asynchronously
- **Database Indexes**: Optimize database queries
- **CDN**: Use CDN for serving static files

## 🐛 Troubleshooting

### Common Issues

**OpenAI API Key Issues:**
- Ensure `OPENAI_API_KEY` is set correctly
- Check API key permissions and billing status
- Verify network connectivity to OpenAI

**File Upload Issues:**
- Check file size limits (default 10MB)
- Ensure supported file formats (PDF, DOCX, TXT)
- Verify uploads directory permissions

**Database Connection Issues:**
- Verify `DATABASE_URL` format and credentials
- Check database server connectivity
- Falls back to memory storage if database unavailable

**CORS Issues:**
- Configure `ALLOWED_ORIGINS` for your frontend domain
- Check browser network tab for CORS errors
- Verify API endpoints are correctly prefixed with `/api`

### Logging

Enable verbose logging:
```bash
NODE_ENV=development npm run dev
```

Check logs for:
- API request/response details
- File processing errors
- Database connection status
- AI service responses

## 🤝 Support

This standalone API was extracted from the RedThread Career Intelligence Platform. 

### Original Platform Features
- Web application with React frontend
- Mobile app with React Native
- Advanced ML pipeline for resume analysis
- Comprehensive resume database
- Advanced ATS keyword optimization

### Extending the API
The API is designed to be modular and extensible. You can:
- Add new analysis endpoints
- Integrate additional AI services
- Implement custom authentication
- Add new file format support
- Extend database schema

### Contributing
- Follow existing code structure and patterns
- Add tests for new functionality
- Update API documentation
- Ensure backwards compatibility

## 📄 License

This API service is extracted from the RedThread platform. Please refer to your licensing agreement for usage terms.

---

**🚀 Ready to deploy your career intelligence API!**

For questions about deployment or customization, refer to the Replit documentation or contact your development team.