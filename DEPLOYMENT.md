# Production Deployment Guide

This guide covers deploying the Google Trends Analysis web application to various production platforms.

## Table of Contents

- [Quick Start](#quick-start)
- [Platform-Specific Guides](#platform-specific-guides)
  - [Render.com (Recommended)](#rendercom-recommended)
  - [Railway.app](#railwayapp)
  - [Heroku](#heroku)
  - [VPS (DigitalOcean/Linode)](#vps-digitaloceanlinode)
- [Environment Variables](#environment-variables)
- [Custom Domain Setup](#custom-domain-setup)
- [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

1. Git repository (initialize if needed):
   ```bash
   cd /Users/marcussanford/Documents/VSCode/google-trends-analysis
   git init
   git add .
   git commit -m "Initial commit - Google Trends Analysis App"
   ```

2. Create a GitHub repository and push:
   ```bash
   git remote add origin https://github.com/yourusername/google-trends-analysis.git
   git branch -M main
   git push -u origin main
   ```

---

## Platform-Specific Guides

### Render.com (Recommended)

**Why Render?** Free tier, automatic HTTPS, easy setup, no credit card required.

#### Steps:

1. **Sign up** at [render.com](https://render.com)

2. **Create New Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select `google-trends-analysis`

3. **Configure Service**:
   - **Name**: `google-trends-app` (or your choice)
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
   - **Plan**: Free

4. **Set Environment Variables**:
   Go to "Environment" tab and add:
   ```
   FLASK_ENV=production
   FLASK_DEBUG=False
   SECRET_KEY=<generate-random-string>
   ALLOWED_ORIGINS=https://google-trends-app.onrender.com
   ```

5. **Deploy**:
   - Click "Create Web Service"
   - Wait for deployment (5-10 minutes)
   - Your app will be live at `https://google-trends-app.onrender.com`

6. **Update CORS** (after deployment):
   - Copy your actual Render URL
   - Update `ALLOWED_ORIGINS` environment variable
   - Redeploy

---

### Railway.app

**Why Railway?** Modern platform, generous free tier, great developer experience.

#### Steps:

1. **Sign up** at [railway.app](https://railway.app)

2. **Create New Project**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose `google-trends-analysis`

3. **Configure**:
   Railway auto-detects Python and uses `railway.json`
   
4. **Set Environment Variables**:
   In the project settings, add:
   ```
   FLASK_ENV=production
   FLASK_DEBUG=False
   SECRET_KEY=<generate-random-string>
   PORT=5000
   ```

5. **Deploy**:
   - Railway automatically deploys
   - Get your URL from the "Settings" → "Domains"
   - Update `ALLOWED_ORIGINS` with your Railway domain

---

### Heroku

**Why Heroku?** Popular, well-documented, but requires credit card for free tier.

#### Steps:

1. **Install Heroku CLI**:
   ```bash
   brew tap heroku/brew && brew install heroku
   ```

2. **Login**:
   ```bash
   heroku login
   ```

3. **Create App**:
   ```bash
   cd /Users/marcussanford/Documents/VSCode/google-trends-analysis
   heroku create google-trends-app
   ```

4. **Set Environment Variables**:
   ```bash
   heroku config:set FLASK_ENV=production
   heroku config:set FLASK_DEBUG=False
   heroku config:set SECRET_KEY=$(openssl rand -hex 32)
   heroku config:set ALLOWED_ORIGINS=https://google-trends-app.herokuapp.com
   ```

5. **Deploy**:
   ```bash
   git push heroku main
   ```

6. **Open App**:
   ```bash
   heroku open
   ```

---

### VPS (DigitalOcean/Linode)

**Why VPS?** Full control, better for production at scale.

#### Steps:

1. **Create Droplet/Linode**:
   - Ubuntu 22.04 LTS
   - At least 1GB RAM
   - Note the IP address

2. **SSH into Server**:
   ```bash
   ssh root@your-server-ip
   ```

3. **Install Dependencies**:
   ```bash
   apt update
   apt install -y python3 python3-pip nginx git
   ```

4. **Clone Repository**:
   ```bash
   cd /var/www
   git clone https://github.com/yourusername/google-trends-analysis.git
   cd google-trends-analysis
   ```

5. **Install Python Dependencies**:
   ```bash
   pip3 install -r requirements.txt
   ```

6. **Create Environment File**:
   ```bash
   cp .env.example .env
   nano .env
   ```
   
   Update values:
   ```
   FLASK_ENV=production
   FLASK_DEBUG=False
   SECRET_KEY=<generate-random-string>
   ALLOWED_ORIGINS=http://your-server-ip
   HOST=0.0.0.0
   PORT=5000
   ```

7. **Create Systemd Service**:
   ```bash
   nano /etc/systemd/system/google-trends.service
   ```
   
   Add:
   ```ini
   [Unit]
   Description=Google Trends Analysis App
   After=network.target

   [Service]
   User=www-data
   WorkingDirectory=/var/www/google-trends-analysis
   Environment="PATH=/usr/bin"
   ExecStart=/usr/local/bin/gunicorn --config gunicorn.conf.py app:app
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

8. **Configure Nginx**:
   ```bash
   nano /etc/nginx/sites-available/google-trends
   ```
   
   Add:
   ```nginx
   server {
       listen 80;
       server_name your-server-ip;

       location / {
           proxy_pass http://127.0.0.1:5000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```

9. **Enable and Start**:
   ```bash
   ln -s /etc/nginx/sites-available/google-trends /etc/nginx/sites-enabled/
   systemctl enable google-trends
   systemctl start google-trends
   systemctl restart nginx
   ```

10. **Verify**:
    Visit `http://your-server-ip`

---

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `FLASK_ENV` | Environment mode | `production` |
| `FLASK_DEBUG` | Debug mode (must be False) | `False` |
| `SECRET_KEY` | Flask secret key | Random 32-char string |

### Optional Variables

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `PORT` | Server port | `5000` | `8080` |
| `HOST` | Server host | `0.0.0.0` | `127.0.0.1` |
| `ALLOWED_ORIGINS` | CORS allowed origins | `*` | `https://yourdomain.com` |
| `USE_DEMO_DATA` | Use demo endpoint | `True` | `False` |

### Generating a Secret Key

```bash
# On macOS/Linux
openssl rand -hex 32

# Or in Python
python3 -c "import secrets; print(secrets.token_hex(32))"
```

---

## Custom Domain Setup

### For Render/Railway/Heroku:

1. **Add Custom Domain** in platform settings
2. **Update DNS Records**:
   - Add CNAME record pointing to platform URL
   - Wait for DNS propagation (5-60 minutes)
3. **Update Environment Variables**:
   ```
   ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
   ```

### For VPS:

1. **Point Domain to Server IP**:
   - Add A record: `@` → `your-server-ip`
   - Add A record: `www` → `your-server-ip`

2. **Update Nginx Config**:
   ```nginx
   server_name yourdomain.com www.yourdomain.com;
   ```

3. **Install SSL Certificate** (Let's Encrypt):
   ```bash
   apt install certbot python3-certbot-nginx
   certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## Troubleshooting

### Application Won't Start

**Check logs**:
- **Render**: View logs in dashboard
- **Railway**: Click on deployment → View logs
- **Heroku**: `heroku logs --tail`
- **VPS**: `journalctl -u google-trends -f`

**Common issues**:
- Missing environment variables
- Wrong Python version (need 3.9+)
- Port already in use

### CORS Errors

**Symptoms**: Browser console shows CORS policy errors

**Solution**:
1. Verify `ALLOWED_ORIGINS` includes your domain
2. Check protocol (http vs https)
3. Ensure no trailing slashes

### Google Trends Rate Limiting

**Symptoms**: "429 Too Many Requests" or "No data retrieved"

**Solutions**:
1. Use demo endpoint: Change `API_URL` in `script.js` to `/api/trends/demo`
2. Implement caching (future enhancement)
3. Apply for official Google Trends API

### Static Files Not Loading

**Symptoms**: Blank page or missing CSS/JS

**Solution**:
1. Verify Flask is serving static files (check `app.py` routes)
2. Check file paths are correct
3. Clear browser cache

### Health Check Failing

**Symptoms**: Platform shows "unhealthy" status

**Solution**:
1. Verify `/api/health` endpoint works
2. Check timeout settings
3. Ensure server is binding to correct host/port

---

## Performance Optimization

### For Production:

1. **Enable Caching**:
   - Cache Google Trends responses
   - Use Redis for session storage

2. **CDN for Static Files**:
   - Use Cloudflare or similar
   - Reduces server load

3. **Database for Persistence**:
   - Store historical trends data
   - PostgreSQL or MongoDB

4. **Rate Limiting**:
   - Prevent abuse
   - Use Flask-Limiter

---

## Monitoring

### Recommended Tools:

- **Uptime**: UptimeRobot, Pingdom
- **Errors**: Sentry
- **Analytics**: Google Analytics, Plausible
- **Logs**: Platform-specific or Papertrail

---

## Next Steps

After deployment:

1. ✅ Test all functionality
2. ✅ Set up monitoring
3. ✅ Configure custom domain (optional)
4. ✅ Enable SSL/HTTPS
5. ✅ Share with users!

---

## Support

For issues:
1. Check logs first
2. Review this troubleshooting guide
3. Check platform-specific documentation
4. Verify environment variables

---

**Congratulations!** Your Google Trends Analysis app is now live in production! 🎉
