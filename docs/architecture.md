# 🏗️ Weekly Waffle — Application Architecture

This document outlines the high-level architecture of the Weekly Waffle application, including system design, data flow, and component interactions.

## System Overview

Weekly Waffle is a mobile-first social video sharing platform designed for friends to capture and share weekly life updates within groups. The application follows a client-server architecture with:

- React-based frontend for web and mobile interfaces
- Express.js backend API
- PostgreSQL database with Drizzle ORM
- Cloud storage for video content

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│             │      │             │      │             │
│  Client     │<────>│  Server API │<────>│  Database   │
│             │      │             │      │             │
└─────────────┘      └──────┬──────┘      └─────────────┘
                            │
                            ▼
                     ┌─────────────┐
                     │             │
                     │  Storage    │
                     │             │
                     └─────────────┘
```

## Core Components

### Frontend Architecture

- **Component Structure**: UI components organized by feature and reusability
- **State Management**: React Query for server state, React Context for global app state
- **Routing**: Client-side routing with wouter
- **Authentication**: Session-based authentication with secure cookies

### Backend Architecture

- **API Layer**: Express.js with RESTful endpoints
- **Data Access Layer**: Drizzle ORM for database operations
- **Authentication**: Passport.js for session management
- **File Handling**: Streaming uploads/downloads of video content

### Database Schema

- **Users**: Account information and preferences
- **Groups**: Social groups with members
- **Prompts**: Templates for video content structure
- **Videos**: Metadata for recorded content
- **Comments**: User interactions on videos

```
┌─────────────┐     ┌─────────────┐
│    Users    │────>│   Groups    │
└─────────────┘     └──────┬──────┘
       │                   │
       │                   │
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│   Videos    │<────│   Prompts   │
└──────┬──────┘     └─────────────┘
       │
       │
       ▼
┌─────────────┐
│  Comments   │
└─────────────┘
```

## Key Workflows

### Video Recording Flow

1. User selects a group on waffle day
2. System fetches the current prompt
3. User records video segments for each prompt section
4. Video is processed and uploaded
5. Metadata is stored in the database
6. Group members are notified

### Video Playback Flow

1. User selects a video to watch
2. System fetches video metadata and access permissions
3. Video is streamed from storage
4. Comments and reactions are loaded
5. User interactions are saved in real-time

### Group Management Flow

1. Users can create or join groups
2. Group admins configure settings and prompts
3. System manages waffle days and notifications
4. Content is organized by group and date

## Technical Infrastructure

### Deployment Architecture

- **Web Hosting**: Deployment to modern hosting platforms
- **Database**: Managed PostgreSQL instance
- **Storage**: Cloud-based object storage for videos
- **CDN**: Content delivery network for video streaming

### Mobile Optimization

- **Responsive Design**: Mobile-first approach
- **Progressive Web App**: Offline capabilities
- **Native Features**: Camera access, notifications, background processing

### Security Considerations

- **Authentication**: Secure session management
- **Authorization**: Role-based access control
- **Data Privacy**: Content isolation between groups
- **API Security**: Rate limiting, input validation, CSRF protection

## Development Guidelines

### Code Organization

- **Frontend**: Feature-based organization with shared components
- **Backend**: Domain-driven design with clear separation of concerns
- **Shared**: Common types and utilities shared between frontend and backend

### Development Workflow

- **Local Development**: Environment setup with local databases
- **Testing Strategy**: Unit, integration, and end-to-end testing
- **CI/CD**: Automated building, testing, and deployment

## Future Expansion

- **API Versioning**: Strategy for evolving the API
- **Scalability**: Horizontal scaling for increased load
- **Extensibility**: Plugin system for new features

---

*Note: This architecture document should be expanded with more specific implementation details as the application grows. Each section should be elaborated with more detailed diagrams and specifications as needed.*

## 📝 Changelog

- **2025-04-20**: Initial architecture document created