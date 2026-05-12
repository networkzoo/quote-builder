# Quick Setup Guide - Quote Builder

## What's Been Built

✅ **Complete React + Node.js project structure** with:
- React component (QuoteBuilder.jsx) with real-time pricing
- Express backend API with quote/lead storage
- PostgreSQL database schema (quotes, leads tables)
- Nginx reverse proxy config with SSL
- PM2 process management
- GitHub Actions CI/CD for auto-deployment
- Comprehensive documentation

✅ **Added to tools.networkzoo.ca** - New tile linking to quotes.networkzoo.ca

## Next Steps

### 1. Create GitHub Repository (5 min)
```bash
cd /d/profile/Network\ Zoo/Sanctuary\ -\ Documents/Utilities/Web/IAAS/quote-builder

# Initialize git (already done)
git add .
git commit -m "Initial Quote Builder - React + Node.js + PostgreSQL setup"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_ORG/quote-builder.git
git push -u origin main
```

### 2. Add GitHub Actions Secrets (5 min)
Go to: `https://github.com/YOUR_ORG/quote-builder/settings/secrets/actions`

Add these 3 secrets:
- `DEPLOY_HOST` - Your Ubuntu VM IP
- `DEPLOY_USER` - SSH user (root or ubuntu)
- `DEPLOY_KEY` - SSH private key (generate with `ssh-keygen`)

### 3. Set Up Ubuntu VM (30-45 min)
Follow the detailed steps in [DEPLOYMENT.md](./DEPLOYMENT.md) - **Steps 3 through 5**

Key commands (one-time setup):
```bash
# Install Node, PostgreSQL, Nginx
sudo apt update && sudo apt install -y nodejs postgresql nginx

# Create database and tables
sudo -u postgres psql < database-setup.sql

# Build and start
cd /opt/networkzoo/quote-builder
npm install && npm run build
pm2 start ecosystem.config.js
```

### 4. Configure DNS (5 min)
Add A record to your DNS:
```
quotes  A  [your_vm_ip]
```

### 5. Test (5 min)
```bash
# Once DNS propagates:
curl https://quotes.networkzoo.ca/api/health
# Should return: {"status":"ok","timestamp":"..."}
```

## That's It!

After initial setup:
- Any push to `main` branch = automatic build & deploy ✨
- Updates to tools.networkzoo.ca index.html already point to quotes.networkzoo.ca
- Quote data stored in PostgreSQL for lead tracking

## Key Features Live

✅ Real-time pricing as customers configure infrastructure  
✅ AWS comparison (shows savings %)  
✅ Lead capture (company, contact, email)  
✅ Quote generation (text/clipboard, PDF-ready)  
✅ Admin API to list/view quotes  
✅ Automatic deployment on code push  

## File Structure

```
quote-builder/
├── .github/workflows/       # CI/CD (auto-deploy on push)
├── src/
│   ├── QuoteBuilder.jsx     # React component
│   ├── main.jsx             # Entry point
│   └── index.css
├── server.js                # Node.js Express backend
├── ecosystem.config.js      # PM2 config
├── vite.config.js           # Vite build config
├── package.json
├── README.md
├── DEPLOYMENT.md            # Full setup guide
└── .env.example
```

## Environment Variables Needed

After cloning on VM, create `.env`:
```
DB_USER=quote_user
DB_PASSWORD=your_secure_password
DB_HOST=localhost
DB_NAME=networkzoo_quotes
PORT=3000
NODE_ENV=production
API_URL=https://quotes.networkzoo.ca
```

## Monitoring After Deployment

```bash
# Check status
pm2 status

# View logs
pm2 logs quote-api

# Test API
curl https://quotes.networkzoo.ca/api/health

# Check database
psql -U quote_user -d networkzoo_quotes -h localhost \
  -c "SELECT COUNT(*) FROM quotes;"
```

---

**Questions?** See [DEPLOYMENT.md](./DEPLOYMENT.md) for troubleshooting or detailed steps.
