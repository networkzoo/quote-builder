# NetworkZoo IaaS Quote Builder

Self-service pricing calculator for NetworkZoo infrastructure services. Allows customers to configure infrastructure, see real-time pricing, compare to AWS, and generate quotes.

## Features

- **Real-time pricing**: vCPU (1-32), RAM (1-128 GB), Storage (10GB-5TB)
- **Add-ons**: Windows OS, Backup, Sophos Endpoint, ZTNA Gateway, SQL Server
- **AWS comparison**: Shows savings vs equivalent AWS configuration
- **Lead capture**: Collect company, contact, and email information
- **Quote generation**: Download or email quotes with detailed breakdown
- **Database tracking**: Store quotes and leads for sales follow-up

## Quick Start (Development)

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Run frontend dev server (with API proxy)
npm run dev

# In another terminal, run backend
npm run server
```

Frontend will be available at `http://localhost:5173`

## Production Deployment

See [QuoteBuilder_Deployment_Guide.md](../QuoteBuilder_Deployment_Guide.md) for full Ubuntu VM setup including:
- PostgreSQL database schema
- Nginx reverse proxy configuration
- PM2 process management
- SSL/TLS with Let's Encrypt
- Automated backups

## Architecture

```
quotes.networkzoo.ca
  ├─ React frontend (Vite) → /dist
  ├─ Express backend → /api/*
  └─ PostgreSQL database → quotes, leads tables
```

## API Endpoints

### POST /api/quote/calculate
Calculate pricing based on configuration.

**Request:**
```json
{
  "vcpu": 4,
  "ram": 16,
  "disk": 500,
  "windowsOS": "standard",
  "backup": true,
  "sophos": true,
  "ztna": false,
  "sql": false
}
```

**Response:**
```json
{
  "monthlyPrice": 185.43,
  "annualPrice": 2225.16,
  "components": { ... }
}
```

### POST /api/quote/save
Save quote and capture lead information.

**Request:**
```json
{
  "company": "Acme Corp",
  "contact": "John Doe",
  "email": "john@acme.com",
  "config": { ... },
  "monthlyPrice": 185.43,
  "breakdown": { ... }
}
```

### GET /api/quotes
List all saved quotes (admin only).

### GET /api/quotes/:id
Get a specific quote by ID.

## Database Setup

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE networkzoo_quotes;
CREATE USER quote_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE networkzoo_quotes TO quote_user;
\c networkzoo_quotes

# Create tables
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
```

## Environment Variables

See `.env.example` for all available options. Key variables:

- `DB_USER` - PostgreSQL user
- `DB_PASSWORD` - PostgreSQL password
- `DB_HOST` - Database host (default: localhost)
- `DB_PORT` - Database port (default: 5432)
- `DB_NAME` - Database name
- `PORT` - API server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

## Building for Production

```bash
# Build React frontend
npm run build

# Output goes to ./dist/

# Start with PM2
pm2 start ecosystem.config.js
```

## Monitoring

```bash
# Check service status
pm2 status

# View logs
pm2 logs quote-api

# Test API
curl https://quotes.networkzoo.ca/api/health
```

## License

MIT
