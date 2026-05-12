# Quote Builder Deployment Checklist

## Step 1: Push to GitHub

```bash
cd quote-builder
git add .
git commit -m "Initial Quote Builder setup with React frontend and Node.js backend"
git remote add origin https://github.com/YOUR_ORG/quote-builder.git
git branch -M main
git push -u origin main
```

## Step 2: Set Up GitHub Actions Secrets

In your GitHub repo settings, add these secrets:

- **DEPLOY_HOST**: Your Ubuntu VM IP (e.g., `192.168.1.100`)
- **DEPLOY_USER**: SSH user (usually `root` or `ubuntu`)
- **DEPLOY_KEY**: SSH private key for authentication

```bash
# On your Ubuntu VM, get the public key fingerprint
ssh-keygen -t rsa -b 4096 -f ~/.ssh/quote_deploy -N ""
cat ~/.ssh/quote_deploy.pub >> ~/.ssh/authorized_keys

# Copy the private key content to GitHub secrets
cat ~/.ssh/quote_deploy
```

## Step 3: Ubuntu VM Setup (One-time)

### Install Prerequisites
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs postgresql postgresql-contrib nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

### Create Directory & Clone
```bash
sudo mkdir -p /opt/networkzoo
sudo chown $USER:$USER /opt/networkzoo
cd /opt/networkzoo
git clone https://github.com/YOUR_ORG/quote-builder.git
cd quote-builder
npm install
```

### Set Up Environment Variables
```bash
# Copy example and edit
cp .env.example .env
sudo nano .env

# Key variables to set:
# DB_PASSWORD=your_secure_password
# NODE_ENV=production
```

### Create PostgreSQL Database
```bash
sudo -u postgres psql << EOF
CREATE DATABASE networkzoo_quotes;
CREATE USER quote_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE networkzoo_quotes TO quote_user;
\c networkzoo_quotes

CREATE TABLE quotes (
  id SERIAL PRIMARY KEY,
  company VARCHAR(255) NOT NULL,
  contact_name VARCHAR(255),
  email VARCHAR(255),
  config JSONB,
  monthly_price DECIMAL(10, 2),
  breakdown JSONB,
  status VARCHAR(50) DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE leads (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE,
  company VARCHAR(255),
  contact_name VARCHAR(255),
  quote_id INTEGER REFERENCES quotes(id),
  status VARCHAR(50) DEFAULT 'new',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quotes_created ON quotes(created_at DESC);
CREATE INDEX idx_leads_email ON leads(email);
EOF
```

### Build Frontend
```bash
cd /opt/networkzoo/quote-builder
npm run build
```

### Configure Nginx
```bash
sudo tee /etc/nginx/sites-available/quote-builder > /dev/null << 'EOF'
server {
    listen 80;
    server_name quotes.networkzoo.ca;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name quotes.networkzoo.ca;

    ssl_certificate /etc/letsencrypt/live/quotes.networkzoo.ca/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/quotes.networkzoo.ca/privkey.pem;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # API proxy
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # React static files
    location / {
        root /opt/networkzoo/quote-builder/dist;
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/quote-builder /etc/nginx/sites-enabled/quote-builder
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### Set Up SSL Certificate
```bash
sudo certbot certonly --nginx -d quotes.networkzoo.ca
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### Start Application with PM2
```bash
cd /opt/networkzoo/quote-builder
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Step 4: Verify Deployment

```bash
# Test API
curl https://quotes.networkzoo.ca/api/health

# Check PM2 status
pm2 status

# View logs
pm2 logs quote-api

# Test database connection
psql -U quote_user -d networkzoo_quotes -h localhost -c "SELECT * FROM quotes LIMIT 1;"
```

## Step 5: Configure DNS

Add to your DNS provider:
```
quotes  A  [your_ubuntu_vm_ip_address]
```

Wait 5-10 minutes for propagation, then test:
```bash
ping quotes.networkzoo.ca
```

## Step 6: Future Deployments

After initial setup, any push to `main` or `master` will:
1. Trigger GitHub Actions
2. Build React app
3. SSH into Ubuntu VM
4. Pull latest code
5. Run `npm install` and `npm run build`
6. Restart PM2 process

**That's it!** No manual deployment needed.

---

## Troubleshooting

### GitHub Actions fails with "Permission denied"
- Check SSH key is in `/root/.ssh/authorized_keys` on VM
- Verify `DEPLOY_KEY` secret contains full private key (including `-----BEGIN RSA PRIVATE KEY-----`)
- Test: `ssh -i key.pem user@host "echo ok"`

### Database connection fails
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Verify user permissions
sudo -u postgres psql -c "\du"

# Check firewall isn't blocking port 5432 (shouldn't be needed locally)
```

### Nginx not serving React app
```bash
# Check build output exists
ls -la /opt/networkzoo/quote-builder/dist/

# Verify Nginx config
sudo nginx -t

# Check Nginx error log
sudo tail -f /var/log/nginx/error.log
```

### PM2 process keeps crashing
```bash
# Check error logs
pm2 logs quote-api --err

# Check if port 3000 is already in use
sudo lsof -i :3000

# Restart
pm2 restart quote-api
```

---

## Maintenance

### Daily backup of quotes
```bash
# Add to crontab
0 2 * * * sudo -u postgres pg_dump networkzoo_quotes | gzip > /backups/quotes-$(date +\%Y\%m\%d).sql.gz
```

### Monitor disk space
```bash
df -h /opt/networkzoo/quote-builder/
```

### Update dependencies (quarterly)
```bash
cd /opt/networkzoo/quote-builder
npm update
npm run build
pm2 restart quote-api
```

---

Ready to deploy? Start with **Step 1** and let me know if you hit any issues!
