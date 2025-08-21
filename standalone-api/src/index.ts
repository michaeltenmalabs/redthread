import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import { registerRoutes } from "./routes";

const app = express();

// CORS configuration for API access
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
    if (capturedJsonResponse && Object.keys(capturedJsonResponse).length > 0) {
      const responsePreview = JSON.stringify(capturedJsonResponse).substring(0, 100);
      logLine += ` :: ${responsePreview}${JSON.stringify(capturedJsonResponse).length > 100 ? '...' : ''}`;
    }
    console.log(logLine);
  });

  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'RedThread Career Intelligence API',
    version: '1.0.0',
    description: 'AI-powered career analysis platform API',
    endpoints: {
      health: 'GET /health - Health check',
      documentation: 'GET /api - This documentation',
      resumeAnalysis: {
        recent: 'GET /api/analyses/recent - Get recent analyses',
        byId: 'GET /api/analyses/:id - Get specific analysis',
        analyze: 'POST /api/analyze-resume - Upload and analyze resume'
      },
      jobAnalysis: {
        analyze: 'POST /api/analyze-job - Analyze job posting'
      },
      contractAnalysis: {
        analyzeText: 'POST /api/analyze-contract - Analyze contract text',
        analyzeFile: 'POST /api/analyze-contract-file - Upload and analyze contract',
        convertAndAnalyze: 'POST /api/convert-and-analyze-contract - Analyze with PDF annotation'
      },
      resumeDatabase: {
        stats: 'GET /api/resume-stats - Database statistics',
        referenceData: 'GET /api/reference-data/:position - Get position reference data',
        processCSV: 'POST /api/process-csv - Process resume CSV data'
      }
    },
    authentication: 'None (consider implementing API keys for production)',
    rateLimit: 'None (consider implementing for production)'
  });
});

(async () => {
  try {
    const server = await registerRoutes(app);

    // Global error handler
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      
      console.error('API Error:', {
        status,
        message,
        stack: err.stack,
        url: _req.url,
        method: _req.method
      });

      res.status(status).json({ 
        error: message,
        timestamp: new Date().toISOString()
      });
    });

    // 404 handler for unknown routes
    app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Endpoint not found',
        message: `${req.method} ${req.originalUrl} is not a valid API endpoint`,
        availableEndpoints: '/api'
      });
    });

    const port = process.env.PORT || 5000;
    server.listen(port, '0.0.0.0', () => {
      console.log(`🚀 RedThread API Server running on port ${port}`);
      console.log(`📚 API Documentation: http://localhost:${port}/api`);
      console.log(`💓 Health Check: http://localhost:${port}/health`);
      console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
})();