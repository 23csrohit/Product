# Product Inventory Management System

## Overview

This is a full-stack inventory management application built with React frontend and Express backend. The system allows users to manage product inventory with features like CRUD operations, CSV import/export, search functionality, category filtering, and inventory history tracking. The application is designed for businesses to efficiently track their product stock levels and manage inventory data.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite as the build tool
- **UI Library**: Shadcn/ui components built on top of Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Development Setup**: Uses ESM modules with tsx for development and esbuild for production builds
- **API Design**: RESTful API endpoints with JSON responses
- **Error Handling**: Centralized error handling middleware with structured error responses
- **Request Logging**: Custom middleware for API request/response logging

### Data Layer
- **ORM**: Drizzle ORM for type-safe database operations and migrations
- **Database**: PostgreSQL as the primary database (configured for Neon serverless)
- **Schema Design**: Relational schema with products and inventory_history tables
- **Storage Abstraction**: Interface-based storage layer with in-memory implementation for development

### Key Features Implementation
- **Product Management**: Full CRUD operations with validation and unique constraints
- **Search & Filtering**: Real-time search by product name and category-based filtering
- **CSV Operations**: Import/export functionality with duplicate detection and validation
- **Inventory Tracking**: Historical logging of inventory changes with timestamps and user attribution
- **Responsive Design**: Mobile-first approach with adaptive layouts

### Validation & Type Safety
- **Schema Validation**: Zod schemas shared between frontend and backend for consistent validation
- **TypeScript**: End-to-end type safety from database schema to UI components
- **Data Transformation**: Automated schema generation from database tables using Drizzle

## External Dependencies

### Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Environment Configuration**: DATABASE_URL for database connection management

### UI & Styling
- **Radix UI**: Accessible primitive components for complex UI patterns
- **Tailwind CSS**: Utility-first CSS framework with custom configuration
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Type-safe variant management for component styling

### Development Tools
- **Vite**: Fast build tool with HMR and modern JavaScript features
- **TSX**: TypeScript execution for development server
- **ESBuild**: Fast bundler for production builds
- **Replit Integration**: Development environment integration with cartographer and error overlay

### File Processing
- **CSV Parse/Stringify**: Server-side CSV file processing for import/export operations
- **Multer**: Multipart form data handling for file uploads

### Utility Libraries
- **Date-fns**: Date manipulation and formatting
- **clsx & twMerge**: Conditional CSS class management
- **Nanoid**: Unique ID generation for development purposes