# Deployment Guide

## Option 1: Vercel (Recommended - Free & Anonymous)

Vercel offers free hosting with custom domains and doesn't require personal information beyond a GitHub account.

### Steps:
1. Create a GitHub repository with your code
2. Remove any development-only scripts from `client/index.html` if present
3. Sign up at vercel.com (use GitHub OAuth)
4. Import your repository
5. Add environment variable: `OPENAI_API_KEY`
6. Deploy automatically

### Vercel Configuration
Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server/index.ts",
      "use": "@vercel/node"
    },
    {
      "src": "package.json",
      "use": "@vercel/static-build"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/server/index.ts"
    },
    {
      "src": "/(.*)",
      "dest": "/dist/public/$1"
    }
  ]
}
```

## Option 2: Railway

Railway offers simple deployment with automatic HTTPS.

### Steps:
1. Install Railway CLI: `npm install -g @railway/cli`
2. Login: `railway login`
3. Deploy: `railway up`
4. Add environment variables via dashboard

## Option 3: Render

Free tier with automatic deploys from GitHub.

### Steps:
1. Connect GitHub repository
2. Set build command: `npm run build`
3. Set start command: `npm start`
4. Add environment variables

## Option 4: DigitalOcean App Platform

Simple container deployment.

### Steps:
1. Create account at digitalocean.com
2. Use App Platform
3. Connect repository
4. Configure environment variables

## Option 5: Self-Hosted VPS

For complete control and anonymity.

### Requirements:
- Ubuntu/Debian VPS
- Domain name (optional)

### Setup Script:
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Clone and setup project
git clone <your-repo-url>
cd redthread-resume-analysis
npm install
npm run build

# Set environment variables
echo "OPENAI_API_KEY=your-key-here" > .env
echo "NODE_ENV=production" >> .env
echo "PORT=3000" >> .env

# Start with PM2
pm2 start dist/index.js --name "redthread"
pm2 startup
pm2 save

# Install nginx (optional, for reverse proxy)
sudo apt install nginx
```

### Nginx Configuration (optional):
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Environment Variables Needed

```env
OPENAI_API_KEY=sk-...
NODE_ENV=production
PORT=3000
```

## Custom Domain Setup

Most platforms support custom domains:
1. Purchase domain from domain registrar
2. Point DNS to platform's servers
3. Enable SSL (usually automatic)

## Security Considerations

- Keep OpenAI API key secure
- Use HTTPS in production
- Consider rate limiting for public deployments
- Monitor usage to avoid unexpected costs

## Cost Estimates

- **Vercel**: Free tier (sufficient for most use)
- **Railway**: ~$5/month
- **Render**: Free tier available
- **DigitalOcean**: $5-12/month
- **VPS**: $5-20/month depending on provider

The main cost will be OpenAI API usage (~$0.01-0.03 per resume analysis).