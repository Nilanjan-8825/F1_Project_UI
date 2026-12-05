# React UI Generation Prompt & Instructions

**Copy and paste the text below into an AI coding assistant (like Cursor, v0, Claude, or ChatGPT) to generate your frontend!**

***

## Context
I have built a FastAPI backend for an F1 Data Dashboard and AI Chatbot. I now need to build a sleek, modern, and highly responsive frontend using **React**, **Vite**, **Tailwind CSS**, and **Recharts** (for data visualization). 

The application needs to feel premium, utilizing a dark-mode-first aesthetic inspired by the official Formula 1 website (vibrant F1 red accents `#E10600`, dark grays, and crisp typography like 'Inter' or 'Outfit').

## Layout & Architecture
The UI should have two main sections and a global floating element:

1. **Top Navigation / Tabs**:
   - A modern navbar with tabs for: 
     - **Telemetry Dashboard**
     - **Standings & Results**
2. **Telemetry Dashboard Tab**:
   - Needs three dropdowns at the top: `Year` (2024, 2025, 2026), `Race Event`, and `Session` (e.g., Q, R, FP1).
   - Below the controls, display beautiful line charts using `Recharts` comparing throttle, speed, and distance for top drivers.
3. **Standings & Results Tab**:
   - A clean, modern data table showing Driver Standings (Position, Driver, Points). 
   - Row styling should be sleek, perhaps with subtle hover animations.
4. **Floating AI Chatbot (Global)**:
   - A circular floating action button (FAB) at the bottom right corner with a spark/chat icon.
   - When clicked, it smoothly expands into a chat window panel.
   - The chat interface needs a message history area, an input box, and a submit button.
   - The chatbot must support rendering **Markdown** text and rendering tables/charts dynamically if the bot returns `visual_data`.

## API Endpoints Overview
The frontend must integrate with these backend endpoints (base URL: `http://localhost:8000`):

**1. Telemetry Data**
- `GET /api/telemetry?year={year}&event={event}&session={session}`
- Returns a JSON object where keys are driver abbreviations (e.g., "VER", "NOR") containing arrays of `distance`, `throttle`, and `speed`.

**2. Driver Standings**
- `GET /api/standings?year={year}`
- Returns an array of objects: `[{"position": 1, "driver": "VER", "points": 393}, ...]`

**3. Schedule (For Dropdowns)**
- `GET /api/schedule?year={year}`
- Returns array of race events to populate the Event dropdown.

**4. AI Chatbot**
- `POST /api/chat`
- **Request Body**: 
  ```json
  {
    "question": "User's message here",
    "session_id": "uuid-string (store in state/localstorage, pass null on first message)",
    "user": "Guest"
  }
  ```
- **Response**:
  ```json
  {
    "session_id": "uuid-string",
    "text": "Markdown formatted response...",
    "citations": ["FastF1 API"],
    "visual_data": null 
    // OR visual_data can be: {"type": "table" | "pie_chart", "title": "...", "data": [...]}
  }
  ```

## Key Requirements & Instructions for the AI
1. **Design System**: Use a dark theme (`bg-zinc-950`, `text-zinc-100`). Use the F1 Red (`#E10600`) for active states, buttons, and the chatbot bubble. Implement glassmorphism (`backdrop-blur`) on the floating chat window and navigation bar.
2. **State Management**: Use standard React hooks (`useState`, `useEffect`). Keep the `session_id` in state so the chat history persists across a single session.
3. **Chat Rendering**: Use `react-markdown` to render the `text` returned from the `/api/chat` endpoint. If `visual_data` is returned with `type: "table"`, render a custom Tailwind table beneath the text message.
4. **Loading States**: Show sleek skeleton loaders or spinners while fetching telemetry data and while waiting for the chatbot to reply.
5. **Component Structure**: Break the code down into logical components: `Navbar`, `TelemetryDashboard`, `Standings`, `ChatWidget`, and `ChatMessage`.

Please generate the React components, styles, and API fetching logic to bring this dashboard to life!
