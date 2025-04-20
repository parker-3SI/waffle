# 🧇 Weekly Waffle — UI Components Reference Guide

This document serves as a centralized reference for UI components, icons, and styling across the Weekly Waffle application. It's intended to maintain visual consistency and provide a single source of truth for developers.

## 📱 Navigation & Core UI Elements

| Element | Component | Icon | Description |
|---------|-----------|------|-------------|
| Home Navigation | N/A | 🏠 or `Home` | Main view with group listings |
| Profile | N/A | 👤 or `User` | User profile and settings |
| Create Group | `Button` | ➕ or `Plus` | Floating action button for creating new groups |
| Join Group | `Button` | 👥 or `UserPlus` | Floating action button for joining groups |
| Settings | `Button` | ⚙️ or `Settings` | Access application settings |
| Camera Waffle | `Button` | 🧇+📷 | Custom SVG for recording on waffle day |
| Locked Waffle | `Badge` | 🔒 or `Lock` | Indicator that it's not waffle day yet |

## 🎨 Styling Guidelines

### Colors
- Primary: `#7C3AED` (purple)
- Secondary/Waffle: `#F9C851` (amber)
- Success: `#10B981` (green)
- Warning: `#F59E0B` (amber)
- Danger: `#EF4444` (red)
- Background: `#FFFFFF` (light) / `#111827` (dark)
- Text: `#1F2937` (light) / `#F9FAFB` (dark)

### Button Variations
- Primary: `bg-gradient-to-r from-primary/90 to-primary`
- Waffle: `bg-gradient-to-r from-amber-400 to-amber-500`
- Outline: `border border-input bg-background`

### Status Indicators
- Active: Solid color with shadow
- Inactive: Gray with reduced opacity
- Loading: Animated spinner
- Error: Red outline or background

## 📊 Group Card Elements

| Element | Component | Icon | Description |
|---------|-----------|------|-------------|
| Day Indicator | `Badge` | 📅 or `Calendar` | Shows the day of the week for the group |
| Prompt | `Text` | 💬 or `MessageSquare` | Current prompt for the group |
| Member Status | `Badge` | ✅ or `UserCheck` | Posts count vs total member count |
| Private Group | `Badge` | 🔒 or `Lock` | Indicates a private group |
| Public Group | `Badge` | 🌐 or `Globe` | Indicates a public group |

## 🎙️ Prompt System

### Prompt Mode Settings

| Setting | Icon | Description |
|---------|------|-------------|
| Single Template Weekly | 🎯 | One fixed prompt used every week |
| Rotate From Selected | 🔁 | Cycle through selected prompts weekly |
| Random | 🎲 | Random prompt chosen each week from the library |
| First Waffler Picks | 🥇 | First person to post chooses prompt |

### Prompt Templates Library

| Template Name | Sections | Icons | Description |
|---------------|----------|-------|-------------|
| Rose / Thorn | Highlight / Lowlight | 🌹 / 🕳️ | Positive and challenging moments |
| Grateful / Anxious | Grateful for / Anxious about | 🙏 / 😰 | Gratitude and concerns |
| High / Low | Best part / Worst part | 📈 / 📉 | Peak and valley of the week |
| Win / L | Something won / lost at | 🏆 / ❌ | Victories and defeats |
| Sweet / Sour | Positive / Frustrating | 🍬 / 🍋 | Pleasant and unpleasant experiences |
| This Week I Learned / Still Figuring Out | Learned / Confused about | 🧠 / ❓ | Knowledge gained and open questions |

## 🎬 Video Recording & Playback

| Element | Component | Icon | Description |
|---------|-----------|------|-------------|
| Record | `Button` | 🔴 or `Video` | Start recording a video |
| Play | `Button` | ▶️ or `Play` | Play a recorded video |
| Pause | `Button` | ⏸️ or `Pause` | Pause video playback |
| Stop | `Button` | ⏹️ or `Square` | Stop recording/playback |
| Timer | `Text` | ⏱️ or `Clock` | Recording/playback duration |
| Flip Camera | `Button` | 🔄 or `FlipCamera` | Switch between front/back camera |

## 📱 Mobile-Specific Components

### Hand Preference Adaptations
- Right-handed: Action buttons on the right side
- Left-handed: Action buttons on the left side
- Tooltip sides inverse to the hand preference

### Mobile Layout Adjustments
- Reduced padding (16px vs 24px)
- Smaller text sizes (base 14px vs 16px)
- Button height adjustments (h-9 for forms, h-12 for floating actions)
- Use of fixed positioning for important actions (bottom navigation)

## 📝 Form Elements

| Element | Component | Description |
|---------|-----------|-------------|
| Input | `Input` | Text input fields with h-9 height |
| Textarea | `Textarea` | Multi-line text input with resize-none class |
| Select | `Select` | Dropdown selection menu |
| Checkbox | `Checkbox` | Boolean option toggle |
| Radio | `RadioGroup` | Single selection from multiple options |
| Toggle | `Switch` | On/off toggle switch |
| Form Label | `FormLabel` | Text label with text-sm class |
| Form Description | `FormDescription` | Helper text with text-xs class |

## 🔄 Loading & Empty States

| State | Component | Icon | Description |
|-------|-----------|------|-------------|
| Loading | `Loader` | ⏳ or `Loader2` | Animated spinner during data fetch |
| Empty List | `Text` | 📭 or `Inbox` | No items available message |
| No Results | `Text` | 🔍 or `Search` | No search results found |
| Error | `Alert` | ⚠️ or `AlertTriangle` | Error message display |

---

**Note**: This document should be kept up-to-date as new UI components are added. Icons should be consistently used across the application to maintain a cohesive user experience.