import React, { useState, useMemo } from 'react';
import { Download, Mail, ArrowRight, ChevronDown } from 'lucide-react';

const QuoteBuilder = () => {
  // Configuration state
  const [config, setConfig] = useState({
    vcpu: 2,
    ram: 4,
    disk: 100,
    windowsOS: 'standard',
    backup: false,
    sophos: false,
    ztna: false,
    sql: false,
  });

  const [company, setCompany] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');

  // Pricing structure (current)
  const pricing = {
    base: 75,
    vcpu: 4.25,
    ram: 0.50,
    disk: 0.018,
    windowsOS: { standard: 35, rds: 25 },
    backup: 15,
    sophos: 17.82,
    ztna: 45,
    sql: 188.67,
  };

  // AWS comparison pricing (approximation)
  const awsPricing = {
    base: 0,
    vcpu: 0.0915, // per hour, ~67/month
    ram: 0.015, // per hour, ~11/month
    disk: 0.10, // per GB-month (gp3)
    windowsOS: 50, // per month
    backup: 30,
  };

  // Calculate costs
  const calculateCost = (pricingModel) => {
    let total = pricingModel.base || 0;
    total += config.vcpu * (pricingModel.vcpu || 0);
    total += config.ram * (pricingModel.ram || 0);
    total += config.disk * (pricingModel.disk || 0);

    if (config.windowsOS !== 'none') {
      total += pricingModel.windowsOS[config.windowsOS] || 0;
    }
    if (config.backup) total += pricingModel.backup || 0;
    if (config.sophos) total += pricingModel.sophos || 0;
    if (config.ztna) total += pricingModel.ztna || 0;
    if (config.sql) total += pricingModel.sql || 0;

    return total;
  };

  const ourPrice = useMemo(() => calculateCost(pricing), [config, pricing]);
  const awsPrice = useMemo(() => calculateCost(awsPricing), [config, awsPricing]);
  const savings = awsPrice - ourPrice;
  const savingsPercent = awsPrice > 0 ? (savings / awsPrice) * 100 : 0;

  // Handle input changes
  const handleSliderChange = (key, value) => {
    setConfig({ ...config, [key]: parseInt(value) });
  };

  const toggleOption = (key) => {
    setConfig({ ...config, [key]: !config[key] });
  };

  // Generate PDF quote
  const generateQuote = () => {
    const quoteData = {
      company: company || 'Unnamed Client',
      contact: contact || 'Not provided',
      email: email || 'not@provided.com',
      timestamp: new Date().toLocaleString(),
      config,
      ourPrice,
      awsPrice,
      savings,
      breakdown: {
        base: pricing.base,
        vcpu: config.vcpu * pricing.vcpu,
        ram: config.ram * pricing.ram,
        disk: config.disk * pricing.disk,
        windows:
          config.windowsOS !== 'none'
            ? pricing.windowsOS[config.windowsOS]
            : 0,
        backup: config.backup ? pricing.backup : 0,
        sophos: config.sophos ? pricing.sophos : 0,
        ztna: config.ztna ? pricing.ztna : 0,
        sql: config.sql ? pricing.sql : 0,
      },
    };

    // Create a simple text output (in production, use html2pdf)
    const quoteText = `
NETWORKZOO.CA IAAS QUOTE
Generated: ${quoteData.timestamp}

CLIENT INFORMATION
==================
Company: ${quoteData.company}
Contact: ${quoteData.contact}
Email: ${quoteData.email}

CONFIGURATION
=============
vCPU: ${quoteData.config.vcpu}
RAM: ${quoteData.config.ram} GB
Disk: ${quoteData.config.disk} GB
Windows OS: ${quoteData.config.windowsOS}
Backup: ${quoteData.config.backup ? 'Yes' : 'No'}
Sophos Endpoint: ${quoteData.config.sophos ? 'Yes' : 'No'}
ZTNA Gateway: ${quoteData.config.ztna ? 'Yes' : 'No'}
SQL Server: ${quoteData.config.sql ? 'Yes' : 'No'}

COST BREAKDOWN (Monthly)
========================
Base Infrastructure: $${quoteData.breakdown.base.toFixed(2)}
vCPU (${quoteData.config.vcpu} × $${pricing.vcpu}): $${quoteData.breakdown.vcpu.toFixed(2)}
RAM (${quoteData.config.ram}GB × $${pricing.ram}): $${quoteData.breakdown.ram.toFixed(2)}
Disk (${quoteData.config.disk}GB × $${pricing.disk}): $${quoteData.breakdown.disk.toFixed(2)}
Windows OS: $${quoteData.breakdown.windows.toFixed(2)}
Backup: $${quoteData.breakdown.backup.toFixed(2)}
Sophos Endpoint: $${quoteData.breakdown.sophos.toFixed(2)}
ZTNA Gateway: $${quoteData.breakdown.ztna.toFixed(2)}
SQL Server: $${quoteData.breakdown.sql.toFixed(2)}

TOTAL MONTHLY COST: $${quoteData.ourPrice.toFixed(2)}
ANNUAL COST: $${(quoteData.ourPrice * 12).toFixed(2)}

VS AWS EQUIVALENT
=================
AWS Estimated Cost: $${quoteData.awsPrice.toFixed(2)}/month
Your Savings: $${quoteData.savings.toFixed(2)}/month
Discount: ${quoteData.savings > 0 ? savingsPercent.toFixed(1) : 0}%

SLA & SUPPORT
=============
• 99.99%+ Uptime Guarantee
• 24/5 Local Support (in-business hours)
• Responsive Technical Team
• Enterprise-grade Security

Quote Valid: 30 days
Next Steps: Contact sales@networkzoo.ca to activate

---
NetworkZoo.ca Infrastructure Services
    `;

    // Copy to clipboard
    navigator.clipboard.writeText(quoteText);
    alert('Quote copied to clipboard. Share via email or download manually.');
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.title}>IaaS Quote Builder</h1>
          <p style={styles.subtitle}>
            Configure your infrastructure, see the price instantly, and compare to AWS.
          </p>
        </div>
      </div>

      <div style={styles.mainGrid}>
        {/* Left Column: Configuration */}
        <div style={styles.configPanel}>
          <h2 style={styles.sectionTitle}>Configure Your Infrastructure</h2>

          {/* vCPU Slider */}
          <div style={styles.controlGroup}>
            <label style={styles.label}>
              vCPU Cores: <span style={styles.value}>{config.vcpu}</span>
            </label>
            <input
              type="range"
              min="1"
              max="32"
              value={config.vcpu}
              onChange={(e) => handleSliderChange('vcpu', e.target.value)}
              style={styles.slider}
            />
            <div style={styles.range}>1 → 32 cores</div>
          </div>

          {/* RAM Slider */}
          <div style={styles.controlGroup}>
            <label style={styles.label}>
              RAM: <span style={styles.value}>{config.ram}</span> GB
            </label>
            <input
              type="range"
              min="1"
              max="128"
              value={config.ram}
              onChange={(e) => handleSliderChange('ram', e.target.value)}
              style={styles.slider}
            />
            <div style={styles.range}>1 GB → 128 GB</div>
          </div>

          {/* Disk Slider */}
          <div style={styles.controlGroup}>
            <label style={styles.label}>
              Storage: <span style={styles.value}>{config.disk}</span> GB
            </label>
            <input
              type="range"
              min="10"
              max="5000"
              value={config.disk}
              onChange={(e) => handleSliderChange('disk', e.target.value)}
              style={styles.slider}
            />
            <div style={styles.range}>10 GB → 5 TB</div>
          </div>

          {/* Windows OS Selector */}
          <div style={styles.controlGroup}>
            <label style={styles.label}>Operating System</label>
            <select
              value={config.windowsOS}
              onChange={(e) => setConfig({ ...config, windowsOS: e.target.value })}
              style={styles.select}
            >
              <option value="none">None (Linux/FreeBSD)</option>
              <option value="standard">Windows Server Standard</option>
              <option value="rds">Windows 11 RDS + TSPlus</option>
            </select>
          </div>

          {/* Add-on Checkboxes */}
          <div style={styles.addonSection}>
            <h3 style={styles.addonTitle}>Add-ons</h3>

            <label style={styles.checkbox}>
              <input
                type="checkbox"
                checked={config.backup}
                onChange={() => toggleOption('backup')}
              />
              <span>Backup (10GB monthly = $15)</span>
            </label>

            <label style={styles.checkbox}>
              <input
                type="checkbox"
                checked={config.sophos}
                onChange={() => toggleOption('sophos')}
              />
              <span>Sophos Endpoint Protection ($17.82)</span>
            </label>

            <label style={styles.checkbox}>
              <input
                type="checkbox"
                checked={config.ztna}
                onChange={() => toggleOption('ztna')}
              />
              <span>ZTNA Security Gateway ($45)</span>
            </label>

            <label style={styles.checkbox}>
              <input
                type="checkbox"
                checked={config.sql}
                onChange={() => toggleOption('sql')}
              />
              <span>SQL Server License (min 2 cores = $188.67)</span>
            </label>
          </div>
        </div>

        {/* Right Column: Pricing & Quote */}
        <div style={styles.pricePanel}>
          {/* Price Display */}
          <div style={styles.priceBox}>
            <h2 style={styles.priceTitle}>Your Monthly Cost</h2>
            <div style={styles.priceDisplay}>
              <span style={styles.currency}>$</span>
              <span style={styles.amount}>{ourPrice.toFixed(2)}</span>
              <span style={styles.period}>/month</span>
            </div>
            <div style={styles.annualPrice}>
              ${(ourPrice * 12).toFixed(2)} annually
            </div>

            {/* AWS Comparison */}
            <div style={styles.comparisonBox}>
              <h3 style={styles.comparisonTitle}>vs AWS Equivalent</h3>
              <div style={styles.comparisonRow}>
                <span>AWS estimated:</span>
                <span style={styles.awsPrice}>${awsPrice.toFixed(2)}</span>
              </div>
              <div style={styles.comparisonRow}>
                <span>You save:</span>
                <span style={styles.savings}>
                  ${savings.toFixed(2)} ({savingsPercent.toFixed(0)}%)
                </span>
              </div>
            </div>

            {/* Features */}
            <div style={styles.featuresBox}>
              <h3 style={styles.featureTitle}>What You Get</h3>
              <ul style={styles.featureList}>
                <li>99.99%+ Uptime SLA</li>
                <li>Local, responsive support</li>
                <li>Enterprise-grade security</li>
                <li>No egress fees</li>
                <li>Transparent pricing</li>
              </ul>
            </div>
          </div>

          {/* Quote Form */}
          <div style={styles.quoteForm}>
            <h3 style={styles.formTitle}>Request Quote</h3>

            <input
              type="text"
              placeholder="Company name"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              style={styles.input}
            />

            <input
              type="text"
              placeholder="Your name"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              style={styles.input}
            />

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
            />

            <button onClick={generateQuote} style={styles.primaryButton}>
              <Download size={16} />
              Generate Quote
            </button>

            <button style={styles.secondaryButton}>
              <Mail size={16} />
              Email Quote
            </button>

            <p style={styles.disclaimer}>
              Quote valid for 30 days. Prices exclude firewall licensing (shared infrastructure cost ~$40-45/month for small deployments).
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={styles.footer}>
        <p>Questions? Contact <strong>sales@networkzoo.ca</strong></p>
        <p style={styles.footerNote}>
          All pricing in CAD. Enterprise custom quotes available.
        </p>
      </div>
    </div>
  );
};

// Styles
const styles = {
  container: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    backgroundColor: '#f8f9fa',
    minHeight: '100vh',
    color: '#1a1a1a',
  },
  header: {
    background: 'linear-gradient(135deg, #0f2a4d 0%, #1a4d73 100%)',
    color: 'white',
    padding: '3rem 2rem',
    textAlign: 'center',
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 700,
    margin: '0 0 0.5rem',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '1.1rem',
    opacity: 0.95,
    margin: 0,
    fontWeight: 300,
  },
  mainGrid: {
    maxWidth: '1200px',
    margin: '2rem auto',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '2rem',
    padding: '0 2rem',
  },
  configPanel: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '2rem',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  pricePanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  sectionTitle: {
    fontSize: '1.3rem',
    fontWeight: 600,
    marginBottom: '1.5rem',
    color: '#0f2a4d',
  },
  controlGroup: {
    marginBottom: '2rem',
  },
  label: {
    display: 'block',
    fontSize: '0.95rem',
    fontWeight: 500,
    marginBottom: '0.75rem',
    color: '#333',
  },
  value: {
    color: '#0f2a4d',
    fontWeight: 700,
  },
  slider: {
    width: '100%',
    height: '6px',
    borderRadius: '3px',
    background: '#ddd',
    outline: 'none',
    WebkitAppearance: 'none',
    cursor: 'pointer',
  },
  range: {
    fontSize: '0.85rem',
    color: '#999',
    marginTop: '0.5rem',
  },
  select: {
    width: '100%',
    padding: '0.75rem',
    borderRadius: '6px',
    border: '1px solid #ddd',
    fontSize: '0.95rem',
    backgroundColor: 'white',
    cursor: 'pointer',
  },
  addonSection: {
    marginTop: '2rem',
    paddingTop: '2rem',
    borderTop: '1px solid #eee',
  },
  addonTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    marginBottom: '1rem',
    color: '#0f2a4d',
  },
  checkbox: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '0.75rem',
    cursor: 'pointer',
    fontSize: '0.95rem',
    color: '#555',
  },
  priceBox: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '2rem',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  priceTitle: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: '#999',
    margin: '0 0 1rem',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  priceDisplay: {
    display: 'flex',
    alignItems: 'baseline',
    marginBottom: '0.5rem',
  },
  currency: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#0f2a4d',
    marginRight: '0.25rem',
  },
  amount: {
    fontSize: '3rem',
    fontWeight: 700,
    color: '#0f2a4d',
  },
  period: {
    fontSize: '1rem',
    color: '#999',
    marginLeft: '0.5rem',
  },
  annualPrice: {
    fontSize: '0.9rem',
    color: '#999',
    marginBottom: '1.5rem',
  },
  comparisonBox: {
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    padding: '1rem',
    marginBottom: '1.5rem',
    border: '1px solid #eee',
  },
  comparisonTitle: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#666',
    margin: '0 0 0.75rem',
    textTransform: 'uppercase',
  },
  comparisonRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.95rem',
    marginBottom: '0.5rem',
    color: '#555',
  },
  awsPrice: {
    color: '#999',
    fontWeight: 500,
  },
  savings: {
    color: '#22c55e',
    fontWeight: 700,
  },
  featuresBox: {
    marginTop: '1.5rem',
  },
  featureTitle: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#666',
    margin: '0 0 0.75rem',
    textTransform: 'uppercase',
  },
  featureList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    fontSize: '0.9rem',
    color: '#555',
  },
  quoteForm: {
    backgroundColor: '#0f2a4d',
    color: 'white',
    borderRadius: '12px',
    padding: '2rem',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  formTitle: {
    fontSize: '1.1rem',
    fontWeight: 600,
    marginBottom: '1.5rem',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    marginBottom: '1rem',
    borderRadius: '6px',
    border: 'none',
    fontSize: '0.95rem',
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: 'white',
    boxSizing: 'border-box',
  },
  primaryButton: {
    width: '100%',
    padding: '0.75rem',
    marginBottom: '0.75rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#22c55e',
    color: 'white',
    fontWeight: 600,
    fontSize: '0.95rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  secondaryButton: {
    width: '100%',
    padding: '0.75rem',
    marginBottom: '1rem',
    borderRadius: '6px',
    border: '1px solid rgba(255,255,255,0.3)',
    backgroundColor: 'transparent',
    color: 'white',
    fontWeight: 600,
    fontSize: '0.95rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  disclaimer: {
    fontSize: '0.8rem',
    color: 'rgba(255,255,255,0.7)',
    margin: 0,
    lineHeight: 1.5,
  },
  footer: {
    textAlign: 'center',
    padding: '3rem 2rem',
    borderTop: '1px solid #eee',
    backgroundColor: 'white',
    color: '#666',
  },
  footerNote: {
    fontSize: '0.85rem',
    margin: '0.5rem 0 0',
    color: '#999',
  },
};

export default QuoteBuilder;
