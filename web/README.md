# 🌐 Kinetic Web Dashboard

The web interface for the Kinetic Motion Intelligence Network - a Next.js application providing dataset marketplace, contributor portal, and analytics dashboard.

## 🎯 Overview

The Kinetic Web Dashboard serves as the central hub for:
- **Dataset Marketplace**: Browse, purchase, and license motion datasets
- **Contributor Portal**: Track earnings, manage data ownership, view analytics
- **Admin Interface**: Dataset curation, user management, platform analytics
- **API Gateway**: RESTful endpoints for mobile app integration

## ✨ Key Features

### 🛒 Dataset Marketplace
- Browse motion datasets with rich metadata
- Filter by hand, finger, action type, duration
- Preview data quality and sample rates
- Secure NFT-based purchasing with smart contracts
- Instant CSV download after purchase

### 👤 Contributor Dashboard
- **Motion Points Balance**: Track earnings from data contributions
- **Session History**: View all recorded motion sessions
- **Analytics**: Contribution streaks, popular datasets, earnings over time
- **Data Management**: Delete sessions, export data, manage privacy settings

### 📊 Real-time Analytics
- Live contribution metrics and platform statistics
- Dataset popularity and licensing trends
- Contributor leaderboards and achievement tracking
- Revenue analytics for data creators

### 🔐 Wallet Integration
- Seamless blockchain connectivity via ethers.js
- Smart contract interactions for NFT minting and licensing
- Automated royalty distribution to contributors
- Secure transaction history and audit trails

## 🛠 Tech Stack

- **Framework**: Next.js 16.1.0 with App Router
- **Frontend**: React 19.2.0 + TypeScript
- **Styling**: Tailwind CSS + Radix UI components
- **Database**: Supabase (PostgreSQL) with real-time subscriptions
- **Blockchain**: ethers.js for smart contract interactions
- **Charts**: Recharts for data visualization
- **Authentication**: Integrated with mobile app wallet system

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account and project
- Deployed smart contracts (see `/contracts` folder)

### Installation
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Configure environment variables (see below)
# Start development server
npm run dev
```

### Environment Variables
Create `.env.local` with:
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Blockchain Configuration  
NEXT_PUBLIC_CONTRACT_ADDRESS=deployed_contract_address
NEXT_PUBLIC_CHAIN_ID=5003  # Mantle Sepolia
PRIVATE_KEY=deployer_wallet_private_key

# API Configuration
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

### Database Setup
```bash
# Run Supabase migrations
cd database
# Apply schema files in order:
# 1. Initial tables
# 2. add_action_type_columns.sql  
# 3. create_purchases_table.sql
```

## 📁 Project Structure

```
web/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── dataset/          # Dataset management endpoints
│   │   ├── marketplace/      # Marketplace data endpoints
│   │   └── sessions/         # Session upload/management
│   ├── dashboard/            # Contributor dashboard pages
│   ├── marketplace/          # Public marketplace pages
│   └── globals.css           # Global styles
├── components/               # Reusable UI components
│   ├── ui/                   # Base Radix UI components
│   ├── charts/               # Data visualization components
│   └── marketplace/          # Marketplace-specific components
├── database/                 # Supabase schema and migrations
├── lib/                      # Utilities and configurations
│   ├── supabase.ts          # Database client
│   ├── blockchain.ts        # Smart contract utilities
│   └── utils.ts             # Helper functions
├── hooks/                    # Custom React hooks
├── types/                    # TypeScript type definitions
└── public/                   # Static assets
```

## 🔌 API Endpoints

### Dataset Management
- `GET /api/marketplace` - List available datasets
- `GET /api/dataset/[id]` - Get dataset details
- `GET /api/dataset/[id]/download` - Download purchased dataset
- `POST /api/dataset/purchase` - Purchase dataset NFT

### Session Management  
- `POST /api/sessions` - Upload new motion session
- `GET /api/sessions/[userId]` - Get user's sessions
- `DELETE /api/sessions/[id]` - Delete session

### Analytics
- `GET /api/analytics/contributor/[userId]` - Contributor stats
- `GET /api/analytics/platform` - Platform-wide metrics

## 🎨 Design System

Following Kinetic's **calm • warm • ethical • empowering** design principles:

### Color Palette
```css
/* Primary Colors */
--background: #ffffff;
--foreground: #252525;
--primary: #343434;

/* Chart Colors */
--chart-1: #f59e0b; /* Amber */
--chart-2: #3b82f6; /* Blue */
--chart-3: #6366f1; /* Indigo */
--chart-4: #84cc16; /* Lime */
--chart-5: #f97316; /* Orange */
```

### Typography
- **Headers**: Clean, minimal sans-serif
- **Body**: Readable, accessible font sizes
- **Data**: Monospace for numbers and technical content

### Component Guidelines
- **Gentle interactions**: Soft hover states, smooth transitions
- **Clear hierarchy**: Obvious primary/secondary actions
- **Accessible**: WCAG 2.1 AA compliance
- **Mobile-first**: Responsive design for all screen sizes

## 🔄 Data Flow

### Session Upload (from Mobile App)
1. Mobile app captures motion data
2. POST to `/api/sessions` with metadata
3. Store in Supabase with wallet attribution
4. Trigger smart contract minting
5. Update contributor dashboard in real-time

### Dataset Purchase Flow
1. User browses marketplace
2. Selects dataset and initiates purchase
3. Smart contract handles NFT transfer and payment
4. Backend validates blockchain transaction
5. Enables CSV download access
6. Updates analytics and contributor earnings

### Real-time Updates
- Supabase real-time subscriptions for live data
- WebSocket connections for marketplace updates
- Optimistic UI updates for better UX

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:api      # API endpoint tests
npm run test:components  # Component tests
npm run test:integration # End-to-end tests

# Test database connections
npm run test:db
```

## 🚀 Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Environment Variables (Production)
Set the same variables as development, but with production URLs:
- Supabase production project
- Mainnet contract addresses
- Production API endpoints

### Database Migrations
```bash
# Apply migrations to production
supabase db push --linked
```

## 🔧 Development

### Adding New API Routes
1. Create route handler in `app/api/`
2. Add TypeScript types in `types/`
3. Update API documentation
4. Add tests in `__tests__/api/`

### Adding New Components
1. Create component in `components/`
2. Follow design system guidelines
3. Add Storybook stories (if applicable)
4. Include accessibility considerations

### Database Changes
1. Create migration SQL file in `database/`
2. Test locally with Supabase CLI
3. Update TypeScript types
4. Document schema changes

## 🐛 Troubleshooting

### Common Issues

**"Supabase connection failed"**
- Verify URL and keys in `.env.local`
- Check network connectivity
- Ensure Supabase project is active

**"Smart contract errors"**
- Verify contract address and network
- Check wallet has sufficient gas
- Ensure ABI is up to date

**"API routes not working"**
- Check Next.js server is running
- Verify environment variables
- Check browser network tab for errors

### Debug Mode
```bash
# Enable verbose logging
NODE_ENV=development npm run dev

# Database query logging
DEBUG=supabase:* npm run dev
```

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Radix UI](https://www.radix-ui.com/docs)

## 🤝 Contributing

1. Follow the main project contributing guidelines
2. Ensure all components are accessible
3. Add tests for new features
4. Update documentation
5. Follow the established design system

---

**Part of the Kinetic Motion Intelligence Network** 🧠✨