<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/896c3795-349d-4441-bbb9-0135af1e043f

## Features

- **Urban Tree Plantation Optimization**: AI-powered optimization for Pune Municipal Corporation
- **Real-time Satellite Integration**: Sentinel-2 NDVI data simulation and monitoring
- **Graph-based Connectivity Analysis**: Advanced algorithms for ecological corridor planning
- **Interactive Map Visualization**: Leaflet-based city ward visualization
- **Live Data Streaming**: Server-sent events for real-time updates

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Mapping**: Leaflet, React-Leaflet
- **Charts**: Recharts
- **UI Components**: Radix UI (shadcn/ui)
- **AI Integration**: Google Gemini API

## Run Locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Recent Improvements

- ✅ Fixed TypeScript configuration for React 19
- ✅ Added proper type safety with custom interfaces
- ✅ Implemented loading states and error handling
- ✅ Added input validation and error boundaries
- ✅ Fixed data consistency issues in graph structure
- ✅ Enhanced API error handling and logging
