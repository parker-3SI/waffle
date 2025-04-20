# 📹 Weekly Waffle — Video Recording & Playback Components

This document outlines the design and implementation specifications for video-related components in the Weekly Waffle application.

## Overview

Video is the core content type in Weekly Waffle. The app allows users to record weekly update videos in response to prompts, organized by sections. These videos are then shared within groups and can be viewed by other members.

## 🎬 Video Recording Component

### Technical Specifications
- Maximum video length: 60 seconds per section (configurable by group admins)
- Resolution: 720p (1280×720) default, adjustable based on device capabilities
- Format: MP4 with H.264 encoding for maximum compatibility
- Front/rear camera support with switching capability
- Flash control for low-light conditions
- Video storage: Cloud storage with local caching

### UI Components

```
┌────────────────────────────┐
│ [Prompt Section Display]   │
│                            │
│ [Camera Viewfinder]        │
│                            │
│                            │
│                            │
│                            │
│                            │
│ [Timer]   [Controls]       │
│                            │
└────────────────────────────┘
```

#### Core Controls
| Control | Icon | Component | Description |
|---------|------|-----------|-------------|
| Record/Stop | 🔴/⏹️ | `RecordButton` | Large, centered button that toggles between record and stop |
| Flip Camera | 🔄 | `FlipCameraButton` | Switch between front and rear cameras |
| Flash | ⚡ | `FlashButton` | Toggle flash on/off for rear camera |
| Cancel | ✖️ | `CancelButton` | Discard recording and exit |
| Timer | ⏱️ | `RecordingTimer` | Shows elapsed/remaining time |

#### Record Button States
- Ready: Large, outlined circle
- Recording: Solid red circle with animation
- Processing: Loading spinner
- Review: Check mark icon

### Recording Flow

1. **Preparation Screen**
   - Display prompt section
   - Camera permission request if needed
   - Preview of camera feed
   - Recording guidelines

2. **Recording State**
   - Live recording timer
   - Visual indicator of recording status
   - Ability to pause/resume (optional)
   - Stop button to end current section

3. **Section Transition**
   - Brief review of recorded section
   - Preview of next section
   - Option to re-record current section
   - Button to proceed to next section

4. **Final Review**
   - Playback of complete sectioned video
   - Option to re-record specific sections
   - Submit button to finalize and upload

## 📺 Video Playback Component

### Technical Specifications
- Adaptive bitrate streaming for different network conditions
- Buffer management for smooth playback
- Support for sectioned navigation
- Playback speed control (0.5x, 1x, 1.5x, 2x)
- Picture-in-picture support for mobile

### UI Components

```
┌────────────────────────────┐
│                            │
│ [Video Playback Area]      │
│                            │
│                            │
│                            │
│                            │
│                            │
│ [Controls]                 │
│ [Section Navigation]       │
└────────────────────────────┘
```

#### Playback Controls
| Control | Icon | Component | Description |
|---------|------|-----------|-------------|
| Play/Pause | ▶️/⏸️ | `PlayPauseButton` | Toggle between play and pause |
| Seek | 🔄 | `SeekBar` | Progress bar for video navigation |
| Mute/Unmute | 🔊/🔇 | `VolumeButton` | Toggle audio on/off |
| Fullscreen | ⛶ | `FullscreenButton` | Expand video to fullscreen |
| Speed | ⚡ | `SpeedControl` | Change playback speed |

#### Section Navigation
- Visual timeline with section markers
- Section tabs with icons from prompt
- Current section highlight
- Jump-to-section functionality

### Playback Features

1. **Auto-Section Transitions**
   - Automatic pausing between prompt sections
   - Visual transition effect between sections
   - Section title/icon display during transition

2. **Responsive Layout**
   - Adapts to device orientation
   - Fullscreen toggle for immersive viewing
   - Picture-in-picture for multitasking

3. **Interactive Elements**
   - Timestamp comments linked to specific moments
   - Reaction buttons tied to video sections
   - Share controls for specific sections

4. **Accessibility**
   - Subtitle support
   - Screen reader compatibility
   - Keyboard controls for desktop

## 📱 Mobile-Optimized Design

### Recording Optimizations
- Full-screen camera view to maximize recording space
- Simplified controls for one-handed operation
- Haptic feedback for recording actions
- Orientation lock during recording
- Battery usage optimization

### Playback Optimizations
- Edge-to-edge video display
- Gesture controls (swipe for seeking, tap for play/pause)
- Minimized player for browsing while watching
- Background audio continuation
- Data-saving mode for cellular connections

## 💾 Data Management

### Local Storage Strategy
- Temporary recordings stored locally during creation
- Cached playback for recently viewed videos
- Automatic cleanup of older cached content
- Option to save videos for offline viewing

### Upload Strategy
- Background uploading with progress indicator
- Retry mechanism for failed uploads
- Bandwidth-aware uploading (WiFi vs. cellular)
- Resumable uploads for interrupted connections

## 🔄 Integration with Prompt System

### During Recording
- Display current prompt section prominently
- Show section progress (e.g., "Section 1 of 2")
- Section icons for visual recognition
- Timer limits based on section settings

### During Playback
- Section markers on the progress bar
- Visual indicators of section changes
- Section titles overlaid at transition points
- Jump-to-section navigation

---

This component specification should be used as a reference for developers implementing the video recording and playback functionality in the Weekly Waffle application. UI components should follow the design system outlined in the UI components reference document.