# Project Guidelines & Rules

## UI/UX & Browser Interaction Standards
- **NEVER use native browser popup dialogs**: `window.alert()`, `window.confirm()`, and `window.prompt()` are strictly forbidden. They are an antipattern that breaks immersion, halts rendering, and disrupts mobile/pop-out companion usage.
- **In-Game Dialogs & Modals**: All user notifications, confirmations, and inputs must use in-game retro cyber modal cards or non-blocking canvas/HUD toast feedback.
- **Auditory & Visual Feedback**: Action outcomes must provide tactile visual cues (animations, floating particles, status banner updates) and WebAudio chimes rather than native modal interruptions.
