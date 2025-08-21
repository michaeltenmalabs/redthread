# RedThread API - Production Deployment Guide

This guide will walk you through deploying the RedThread Career Intelligence API to production using Replit's Autoscale deployment service.

## 🎯 Quick Deployment Checklist

- [ ] Environment variables configured
- [ ] OpenAI API key obtained and tested  
- [ ] Database URL configured (optional)
- [ ] Dependencies installed
- [ ] Build process tested
- [ ] Ready for Autoscale deployment

## 🚀 Replit Autoscale Deployment (Recommended)

### Step 1: Pre-Deployment Setup

1. **Install dependencies:**
   ```bash
   cd standalone-api
   npm install
   ```

2. **Test build process:**
   ```bash
   npm run build
   ```

3. **Verify environment setup:**
   ```bash
   # Copy and configure environment
   cp .env.example .env
   # Edit .env with your actual values
   ```

### Step 2: Configure Environment Variables

Set these **required** variables in Replit's deployment settings:

```bash
# Required
OPENAI_API_KEY=sk-your-actual-openai-key-here
NODE_ENV=production

# Optional (for enhanced features)
DATABASE_URL=postgresql://user:pass@host:port/database
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

### Step 3: Deploy on Replit

1. **Access Deployment:**
   - Click the "Deploy" button in your Replit workspace header
   - Select "Autoscale" deployment type

2. **Configure Resources:**
   - **Machine**: 1 vCPU, 2 GiB RAM (recommended for API workloads)
   - **Max machines**: 5 (adjust based on expected traffic)
   - **Run command**: `npm start`

3. **Environment Variables:**
   - Add your environment variables in the deployment settings
   - Ensure `OPENAI_API_KEY` is set correctly

4. **Deploy:**
   - Click "Deploy" to start the deployment process
   - Your API will be live in 2-3 minutes

### Step 4: Verify Deployment

Test your live API:

```bash
# Health check (replace with your deployment URL)
curl https://your-deployment-id.replit.app/health

# API documentation
curl https://your-deployment-id.replit.app/api

# Test resume analysis
curl -X POST https://your-deployment-id.replit.app/api/analyze-resume \
  -F "resume=@sample-resume.txt" \
  -F "targetJob=Software Engineer"
```

## 🔧 Alternative Deployment Options

### Docker Deployment

1. **Create Dockerfile:**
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

2. **Build and deploy:**
   ```bash
   docker build -t redthread-api .
   docker run -p 5000:5000 --env-file .env redthread-api
   ```

### Traditional Server Deployment

```bash
# On your production server
git clone [your-repository]
cd standalone-api
npm install --production
npm run build

# Configure environment
cp .env.example .env
# Edit .env with production values

# Start with process manager
npm install -g pm2
pm2 start npm --name "redthread-api" -- start
```

## 🔐 Production Security Configuration

### API Authentication (Recommended)

Add API key authentication by modifying `src/index.ts`:

```typescript
// Add before routes
app.use('/api', (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  next();
});
```

Then add to your `.env`:
```bash
API_KEY=your-secure-api-key-here
```

### Rate Limiting

Install and configure express-rate-limit:

```bash
npm install express-rate-limit
```

Add to your `src/index.ts`:
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use('/api', limiter);
```

## 📊 Monitoring & Maintenance

### Health Monitoring

Set up automated health checks:
```bash
# Cron job for health monitoring
*/5 * * * * curl -f https://your-api-domain.com/health || echo "API down"
```

### Log Monitoring

Monitor application logs in production:
- Replit: Use built-in log viewer in deployment dashboard
- Docker: `docker logs -f container-id`
- PM2: `pm2 logs redthread-api`

### Performance Monitoring

Consider integrating:
- **New Relic** or **DataDog** for APM
- **Sentry** for error tracking
- **Prometheus + Grafana** for metrics

## 🔄 Updates & Maintenance

### Updating the API

```bash
# Pull latest changes
git pull origin main

# Install new dependencies
npm install

# Rebuild
npm run build

# Restart (method depends on deployment)
# Replit: Redeploy from dashboard
# PM2: pm2 restart redthread-api
# Docker: docker-compose up -d --build
```

### Database Maintenance

If using PostgreSQL:
```bash
# Update database schema
npm run db:push

# Check database health
psql $DATABASE_URL -c "SELECT version();"
```

## 🚨 Troubleshooting

### Common Production Issues

**503 Service Unavailable:**
- Check if the process is running
- Verify port binding (should be 5000)
- Check memory/CPU usage

**OpenAI API Errors:**
- Verify API key is correctly set
- Check OpenAI account billing status
- Monitor rate limits and quotas

**File Upload Issues:**
- Check disk space in uploads directory
- Verify file permissions
- Monitor file size limits

**Memory Issues:**
- Monitor memory usage with `htop` or similar
- Consider increasing container memory
- Implement file cleanup routines

### Debug Mode

Enable debug logging:
```bash
NODE_ENV=development npm start
```

Check specific error logs:
```bash
# For file upload issues
tail -f /var/log/app.log | grep "upload"

# For AI service issues  
tail -f /var/log/app.log | grep "OpenAI"
```

## 📈 Scaling Considerations

### Horizontal Scaling
- Use load balancer (nginx, HAProxy, AWS ALB)
- Deploy multiple API instances
- Share session state via Redis if needed

### Database Scaling
- Use connection pooling
- Consider read replicas for analytics
- Monitor query performance

### File Storage Scaling
- Move from local uploads to AWS S3
- Implement CDN for file serving
- Add background job processing

## 💰 Cost Optimization

### Replit Autoscale Benefits
- **Pay per use**: Only charged when API serves requests
- **Scales to zero**: No cost during idle periods  
- **Automatic scaling**: Handles traffic spikes without intervention
- **Included infrastructure**: SSL, load balancing, and monitoring included

### OpenAI API Costs
- Monitor usage in OpenAI dashboard
- Implement caching for repeated analyses
- Set usage alerts and limits
- Consider prompt optimization to reduce token usage

## 📞 Support & Next Steps

Your standalone API is now ready for production! 

### Key Features Available:
✅ Resume Analysis with ATS scoring  
✅ Job Posting Analysis with red flag detection  
✅ Contract Analysis with legal insights  
✅ File upload support (PDF, DOCX, TXT)  
✅ Health monitoring and error handling  
✅ Database support with memory fallback  
✅ CORS configuration  
✅ Production-ready logging  

### Recommended Next Steps:
1. Set up monitoring and alerting
2. Implement API key authentication
3. Configure rate limiting
4. Set up automated backups
5. Create client SDK/documentation
6. Monitor usage and optimize costs

### Integration Examples:
- Frontend applications (React, Vue, Angular)
- Mobile apps (React Native, Flutter)
- Backend services (Python, Java, .NET)
- No-code platforms (Zapier, Make.com)

Your API is now production-ready and can scale automatically with your usage needs!