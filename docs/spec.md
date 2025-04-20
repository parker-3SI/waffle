# 🧇 Weekly Waffle — Product Specification

## 1. App Overview
Weekly Waffle is a social video-sharing app where users form private groups (“Waffle Groups”) and post short video updates on a specific weekday. The app helps long-distance friends stay connected in a structured, low-pressure way.

Unlike traditional social media, Weekly Waffle:
- Encourages once-a-week, prompt-driven check-ins
- Minimizes phone storage by keeping videos in-app
- Allows responses tied to each section of a video prompt, not just general or timestamped replies

---

## 2. User Roles

- **Authenticated User**
  - Join/create Waffle Groups
  - Upload and watch videos
  - Respond to prompt sections
  - Like comments
  - Set profile preferences

- **Group Admin**
  - Set the group’s Waffle Day
  - Manage group members
  - Select or randomize prompt templates

---

## 3. Core Features

### 3a. Group Management
- Create or join a Waffle Group
- Select a weekly Waffle Day (e.g., Tuesday)
- Invite others via code or link

### 3b. Video Sharing
- Upload short weekly video updates (1–2 min)
- Follow a selected prompt template
- Videos expire or archive after 24 hours
- Watch and respond to other group videos

### 3c. Prompt Templates
- Pre-built templates (e.g. “Highlight/Lowlight”, “Rose/Thorn”, “What I Learned”)
- Group can:
  - Use the same template weekly
  - Randomize templates
  - Let first person to post select the week’s prompt

### 3d. Section-Based Responses (Updated)
- Viewers are prompted to respond after each **section** of a video (e.g., after “Rose” and again after “Thorn”)
- Comments are grouped by section (not timestamped)
- Users can like comments (❤️)
- Encourages thoughtful, focused engagement after each topic

### 3e. Notifications
- Reminder when it’s your group’s Waffle Day
- Alerts when someone posts
- Optional: “Prompt of the Week” alerts

---

## 4. Frontend Requirements

- Built with React / React Native
- Key Views:
  - Home / Feed
  - Record/Upload
  - Group Settings
  - Prompt Picker
  - Sectional Comment Threads
  - User Profile
- Mobile-first UX
- Push Notification support

---

## 5. Backend Requirements

- User Auth (Firebase Auth or similar)
- Secure video storage (e.g., Firebase Storage, AWS S3)
- Group & Member management
- Prompt Template system
- Notification scheduler (e.g., CRON or Cloud Functions)

---

## 6. Database Schema (Example)

```sql
Users
- id
- name
- email
- created_at

Groups
- id
- name
- waffle_day (0=Sun to 6=Sat)
- current_prompt_id
- created_by

GroupMembers
- user_id
- group_id
- role (admin/member)

Prompts
- id
- name
- sections (JSON: [“Rose”, “Thorn”])

Videos
- id
- user_id
- group_id
- prompt_id
- video_url
- created_at
- expires_at

Comments
- id
- video_id
- user_id
- section (e.g. “Rose”)
- text
- created_at

CommentLikes
- id
- comment_id
- user_id
