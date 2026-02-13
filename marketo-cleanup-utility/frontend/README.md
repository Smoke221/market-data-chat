# Marketo Workbench Frontend

Modern React + Vite frontend for the Marketo Workbench application.

## Setup

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

```bash
cd marketo-cleanup-utility/frontend
npm install
```

### Development

Start the development server with hot module replacement:

```bash
npm run dev
```

The app will be available at `http://localhost:5173` with API proxy to `http://localhost:3001`.

### Build

Build for production:

```bash
npm run build
```

Output is generated in `../verify-public` directory, which is served by the Express backend.

## Project Structure

```
src/
├── components/          # Reusable React components
│   ├── Sidebar.tsx
│   ├── Toast.tsx
│   └── LoadingOverlay.tsx
├── views/              # Page views
│   ├── LoginView.tsx
│   ├── DashboardView.tsx
│   ├── UsageView.tsx
│   ├── FieldHealthView.tsx
│   ├── DataDictionaryView.tsx
│   └── CleanupView.tsx
├── services/           # API services
│   └── api.ts
├── types/              # TypeScript types
│   └── index.ts
├── styles/             # CSS styles
│   ├── index.css
│   └── sidebar.css
├── App.tsx             # Main app component
└── main.tsx            # Entry point
```

## Features

- **Modern React 18** with TypeScript
- **Vite** for fast development and optimized builds
- **Axios** for API calls
- **Component-based architecture**
- **Type-safe** with full TypeScript support
- **Responsive design** with CSS Grid and Flexbox
- **Dark theme** with modern UI

## API Integration

The frontend communicates with the backend via `/api` endpoints:

- `/api/config-credentials` - Get pre-filled credentials
- `/api/manual-auth` - Authenticate with Marketo
- `/api/stats` - Dashboard statistics
- `/api/usage` - API usage data
- `/api/field-health` - Field health analysis
- `/api/data-dictionary/*` - Data dictionary exports
- `/api/cache/*` - Cache management

## Development Tips

1. **Hot Module Replacement**: Changes are reflected instantly without page reload
2. **API Proxy**: All `/api` requests are proxied to `http://localhost:3001`
3. **TypeScript**: Full type checking for better development experience
4. **Component Reusability**: Extract common UI patterns into components

## Building for Production

```bash
npm run build
```

The built files are output to `../verify-public` and served by the Express backend at `http://localhost:3001`.

## Deployment

1. Build the frontend: `npm run build`
2. The backend automatically serves the built React app
3. No additional configuration needed

## Troubleshooting

**API calls failing?**
- Ensure backend is running on `http://localhost:3001`
- Check that the proxy configuration in `vite.config.ts` is correct

**Build errors?**
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Clear Vite cache: `rm -rf dist`

**TypeScript errors?**
- Run `npm run build` to see full error messages
- Check that all imports are correct
