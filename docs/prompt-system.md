# 🧠 Weekly Waffle — Prompt System Implementation Guide

This document provides detailed specifications for implementing the prompt system in the Weekly Waffle application.

## Overview

Prompts are the heart of the Weekly Waffle experience, guiding users to create structured video updates. Each prompt consists of multiple sections that users respond to sequentially.

## 🛠️ Prompt Mode Settings

The prompt system supports four different modes that determine how prompts are selected for a group each week:

| Mode | Icon | Description | Implementation |
|------|------|-------------|----------------|
| Single Template Weekly | 🎯 | One fixed prompt used every week | Store a single `promptId` in the group settings |
| Rotate From Selected | 🔁 | Cycle through selected prompts weekly | Store an array of `promptIds` and an index pointer in the group settings |
| Random | 🎲 | Random prompt chosen each week from the library | Store an array of available `promptIds` and randomly select one each waffle day |
| First Waffler Picks | 🥇 | First person to post that week chooses the prompt | First poster selects a prompt before recording, which becomes locked for all subsequent posters that week |

## 🎙️ Prompt Templates Structure

Each prompt template has the following structure:

```typescript
interface PromptTemplate {
  id: number;
  name: string;           // Display name (e.g., "Rose / Thorn")
  description?: string;   // Optional longer description
  sections: string[];     // Array of section names/prompts (e.g., ["Highlight", "Lowlight"])
  icons: string[];        // Corresponding emoji or icon for each section
  color?: string;         // Optional theme color for the prompt
  createdAt: Date;
}
```

## 📋 Standard Prompt Templates Library

| Template ID | Name | Sections | Icons | Description |
|-------------|------|----------|-------|-------------|
| 1 | Rose / Thorn | ["Highlight", "Lowlight"] | ["🌹", "🕳️"] | Share a positive highlight and a challenging lowlight from your week |
| 2 | Grateful / Anxious | ["Grateful for", "Anxious about"] | ["🙏", "😰"] | Express something you're grateful for and something causing anxiety |
| 3 | High / Low | ["Best part", "Worst part"] | ["📈", "📉"] | Describe the best and worst moments of your week |
| 4 | Win / L | ["Something you won at", "Something you lost at"] | ["🏆", "❌"] | Share a victory and a defeat from your week |
| 5 | Sweet / Sour | ["Positive moment", "Frustrating moment"] | ["🍬", "🍋"] | Talk about something sweet (positive) and something sour (frustrating) |
| 6 | This Week I Learned / Still Figuring Out | ["Learned", "Confused about"] | ["🧠", "❓"] | Share something you learned and something you're still working on understanding |

## 🖼️ Prompt Selection UI

The prompt selection interface should:

1. Display prompt options as cards/tiles with:
   - Template name
   - Section icons
   - Visual selected state

2. For admin/group creation:
   - Allow selection of prompt mode
   - For "Single" or "Rotate" modes, enable selection of specific prompts
   - Show preview of how the prompt will appear for users

3. For "First Waffler Picks" mode:
   - First poster sees prompt selection UI before recording
   - Subsequent posters see the already selected prompt

## 📹 Recording Interface with Prompts

When a user records a video with a prompt:

1. Show the current prompt section name prominently
2. Display section icon alongside the text
3. Show progress (e.g., "Section 1 of 2")
4. After recording each section, transition to the next section
5. Allow reviewing all sections before final submission

```
┌────────────────────────────┐
│                            │
│          🌹                │
│     HIGHLIGHT (1/2)        │
│                            │
│   [Camera viewfinder]      │
│                            │
│                            │
│                            │
│   [Record Button]          │
│                            │
└────────────────────────────┘
```

## 📺 Playback Interface with Prompts

When viewing videos recorded with prompts:

1. Segment the video player timeline to show different sections
2. Display the current section name and icon during playback
3. Allow jumping to specific sections
4. Show section transitions with visual indicators

```
┌────────────────────────────┐
│                            │
│   [Video playback]         │
│                            │
├────────┬───────────────────┤
│  🌹     │        🕳️        │
│ HIGHLIGHT│     LOWLIGHT     │
└────────┴───────────────────┘
```

## 🔄 Weekly Rotation Logic

For groups using the "Rotate From Selected" mode:

1. Store the current prompt index in the group settings
2. At the beginning of each new waffle day, increment the index
3. If reaching the end of the selected prompts array, loop back to the beginning
4. Update the group's active prompt for the week

## 🎯 Implementation Guidelines

1. Store prompts in the database with proper relationships to groups
2. Cache the active prompt for quick access
3. Handle prompt rotation at the API level, not the client
4. Enable group admins to add, remove, or reorder prompts
5. Allow custom prompt creation for premium users

## 📱 Mobile Considerations

1. Keep prompt text concise to fit on smaller screens
2. Use icons consistently to help with visual recognition
3. Ensure recording interface is not cluttered by prompt UI
4. Make section navigation clear and touch-friendly

---

This implementation guide should be used alongside the UI components reference to ensure consistent application of the prompt system throughout the Weekly Waffle application.