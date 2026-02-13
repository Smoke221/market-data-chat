# Marketo Workbench

A modern web application for Marketo administrators to monitor API usage, analyze field health, and optimize their Marketo instances.

Built with **React 18 + Vite** frontend and **Node.js + Express** backend.

## Features

### Dashboard
- Instance overview with quick stats
- Static lists, programs, smart lists counts
- Inactive asset detection

### API Usage Monitor
- Real-time API consumption tracking (50,000 daily limit)
- Visual progress chart
- Error tracking and reset timer
- **Persistent cache** - Data survives server restarts

### Field Health Analyzer
- Identify unused and underutilized fields
- Population rate analysis across sample leads
- Empty field detection
- Optimization recommendations

### Data Dictionary
- Download complete lead field schema
- Export all activity types
- List all custom objects
- JSON format for easy integration

## Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Marketo instance with API access
- LaunchPoint API credentials

### Installation

1. **Install backend dependencies**
   ```bash
   npm install
   ```

2. **Install frontend dependencies**
   ```bash
   cd marketo-cleanup-utility/frontend
   npm install
   ```

3. **Configure environment variables** (optional)
   
   Create `.env` file in root directory:
   ```env
   MARKETO_BASE_URL=https://123-ABC-456.mktorest.com
   MARKETO_CLIENT_ID=your_client_id
   MARKETO_CLIENT_SECRET=your_client_secret
   CLEANUP_PORT=3001
   ```

### Development

**Terminal 1 - Backend:**
```bash
npm run verify
```

**Terminal 2 - Frontend (optional, for hot reload):**
```bash
cd marketo-cleanup-utility/frontend
npm run dev
```

Then open:
- Frontend dev: `http://localhost:5173`
- Backend: `http://localhost:3001`

### Production Build

```bash
# Build frontend
cd marketo-cleanup-utility/frontend
npm run build

# Start backend (serves built React app)
npm run verify
```

Open `http://localhost:3001`

## Authentication

1. Enter Marketo REST API endpoint URL
2. Provide LaunchPoint Client ID and Secret
3. Click "Connect to Marketo"

Credentials are stored in memory only (not persisted).

## Persistent Cache

Data is cached to `.cache/marketo-cache.json` and survives server restarts:
- Dashboard stats: 30 minutes
- API usage: 5 minutes  
- Field health: 60 minutes
- Data dictionary: 24 hours

Use refresh buttons to force update.

## API Endpoints

- `GET /api/stats` - Instance statistics
- `GET /api/usage` - API usage data
- `GET /api/field-health` - Field analysis
- `GET /api/data-dictionary/lead-fields` - Lead field schema
- `GET /api/data-dictionary/activity-types` - Activity types
- `GET /api/data-dictionary/custom-objects` - Custom objects
- `POST /api/cache/clear` - Clear cache
- `GET /api/cache/status` - Cache status

## Technology Stack

### Backend
- Node.js with TypeScript
- Express.js for API server
- Axios with rate limiting
- Persistent file-based cache

### Frontend
- React 18 with TypeScript
- Vite for fast builds
- Modern CSS with CSS Variables
- Responsive design

## Project Structure

```
marketo-cleanup-utility/
├── backend files (*.ts)
├── server.ts              # Express server
├── api.ts                 # Marketo API client
├── cache-manager.ts       # Persistent cache
├── types.ts               # TypeScript interfaces
├── config.ts              # Configuration
├── frontend/              # React + Vite app
│   ├── src/
│   │   ├── components/
│   │   ├── views/
│   │   ├── services/
│   │   ├── types/
│   │   ├── styles/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
└── verify-public/         # Built React app (auto-generated)
```

## Troubleshooting

**Frontend not loading?**
- Ensure backend is running: `npm run verify`
- Check that frontend is built: `cd frontend && npm run build`

**API calls failing?**
- Verify backend is on `http://localhost:3001`
- Check Marketo credentials
- Review server logs

**Build errors?**
- Clear node_modules: `rm -rf node_modules && npm install`
- Clear frontend build: `cd frontend && rm -rf dist`

## License

MIT License

---

**Built for Marketo Administrators**
