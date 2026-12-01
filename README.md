# Civic Duty – Smart AI Complaint Assistant

**Civic Duty** is an AI-powered civic complaint management platform connecting citizens, municipal administrators, and field officers through a transparent, multilingual resolution workflow.

**Your Voice, Your City, Your Change.**

## Architecture & Stack

- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 + Vite (`client/`)
- **Backend:** Node.js 24 native TypeScript HTTP API + SQLite (`node:sqlite`) (`server/`)
- **AI Engine:** Google Gemini (`gemini-2.5-flash` via REST API when `GEMINI_API_KEY` is configured in `.env`), with an automatic built-in **Multilingual Local AI Engine** fallback for offline/demo environments.

## Portals Implemented

1. **Citizen Portal:** Register complaints via text, uploaded site photo, or voice (`en-IN`, `hi-IN`, `mr-IN`), pick exact location on the interactive ward map or GPS, preview Gemini AI triage & duplicate alerts, and track resolution timelines.
2. **Admin Dashboard:** Monitor KPIs, inspect the location-based civic issue heatmap and recurring ward hotspots, override priorities, assign/dispatch departments and officers, and merge duplicate complaint clusters.
3. **Department / Officer Portal:** Filter assigned tickets by department and priority, update field progress (`Assigned` → `In Progress` → `Resolved`), upload after-resolution photos, and run AI Before-and-After comparison verification.

## Quick Start

1. Optional: copy `.env.example` to `.env` and set `GEMINI_API_KEY=<your_key>` to enable live Google Gemini multimodal triage and vision verification.
2. Build the frontend:
   ```bash
   npm run build
   ```
3. Start the full-stack server (serves both API and built UI on `http://localhost:4000`):
   ```bash
   npm start
   ```
4. For local hot-reload development, run `npm run dev:server` and `npm run dev:client` in separate terminals.
