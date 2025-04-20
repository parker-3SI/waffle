# 🧇 Weekly Waffle Documentation

## Overview

This directory contains comprehensive documentation for the Weekly Waffle application. These documents serve as the single source of truth for design patterns, component specifications, and implementation guidelines.

## 📚 Documentation Index

| Document | Purpose | When to Reference | When to Update |
|----------|---------|-------------------|----------------|
| [UI Components](./ui-components.md) | Central reference for all UI elements | Before creating new components or modifying existing ones | When adding new UI elements or changing design patterns |
| [Prompt System](./prompt-system.md) | Guidelines for the prompt feature | When working on prompt selection, creation, or playback | When modifying prompt functionality or adding new prompt types |
| [Video Components](./video-components.md) | Specifications for video recording and playback | When working on video-related features | When changing video handling or adding new video features |
| [App Architecture](./architecture.md) | System design and data flow | When making architectural decisions | When significant system changes are implemented |

## 🔄 Documentation Maintenance Process

### When to Reference
- **During Planning**: Review relevant docs before starting new features
- **During Development**: Consult for implementation details and consistency
- **During Code Review**: Verify changes align with documented standards
- **During Testing**: Ensure features meet documented specifications

### When to Update
- **New Features**: Document before or during development
- **Design Changes**: Update immediately when design patterns change
- **Refactoring**: Revise when implementation details change
- **Bug Fixes**: Update if the fix alters documented behavior

### Update Process
1. Identify affected documentation
2. Make relevant updates
3. Ensure consistency across all documentation
4. Link to relevant code or PRs where applicable
5. Add a changelog entry at the end of the document

## 📋 Documentation Structure Guidelines

Each document should include:

- **Clear Title**: Descriptive and concise
- **Overview**: Brief explanation of purpose
- **Detailed Sections**: Organized by feature or component
- **Examples**: Code snippets, UI mockups, or diagrams where helpful
- **Integration Points**: How components interact with other parts of the system
- **Changelog**: Track significant updates at the bottom of each document

## 🔍 How to Find Information

1. Start with this README to find the appropriate document
2. Use the table of contents within each document
3. Search for keywords within files
4. Reference the changelog to understand recent changes

## 🚀 Using Documentation Effectively

- **For New Developers**: Read the overview sections of each document
- **For Feature Development**: Review specific component docs in detail
- **For Refactoring**: Ensure changes align with documented standards
- **For Design**: Reference UI components and visual patterns

## 📝 Changelog

- **2025-04-20**: Initial documentation structure created
  - Added UI Components reference
  - Added Prompt System guide
  - Added Video Components specifications
  - Created central README