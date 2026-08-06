# CRM

CRM is a full-stack customer relationship management platform for managing leads, contacts, companies, projects, tasks, activities, and communications in a unified system. It is designed to help teams organize customer data, improve collaboration, and streamline daily operations.

## Overview

This repository contains a monolithic-style CRM application split into three main parts:

- Frontend client built with React, TypeScript, Vite, and Tailwind CSS
- Backend API built with Express and TypeScript
- Database migration tooling and infrastructure setup for PostgreSQL, Redis, and NATS

## Features

- Lead and contact management
- Company and project tracking
- Task and activity management
- Role-based access and permission handling
- File and document-related workflows
- Notification support through Firebase and messaging infrastructure
- Docker-based local infrastructure for databases and messaging services

## Project Structure

```text
client/              # React frontend
platform-new/        # Express/TypeScript backend
infra/               # Docker Compose and deployment assets
migrations/          # Database migration scripts
```

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Redux Toolkit
- React Query

### Backend
- Node.js
- Express
- TypeScript
- PostgreSQL
- Redis
- NATS
- JWT authentication
- Firebase Admin SDK

## Prerequisites

Make sure the following are installed on your machine:

- Node.js (recommended: latest LTS)
- npm
- Docker and Docker Compose
- PostgreSQL client tools (optional, but useful for debugging)

## Environment Setup

1. Create environment files from the examples:
   - Copy the contents of `platform-new/example.env` to `platform-new/.env`
   - Copy the contents of `migrations/example.env` to `migrations/.env`

2. Update values such as database host, credentials, secrets, and service URLs according to your local or remote environment.

3. Start the supporting infrastructure services:

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis nats
```

## Installation

### Frontend

```bash
cd client
npm install
npm run dev
```

The frontend will usually be available at:

```text
http://localhost:5173
```

### Backend

```bash
cd platform-new
npm install
npm run dev
```

The API will run using the development server configured in the backend package.

### Database Migrations

```bash
cd migrations
npm install
npm run migrate:one
```

## Build

### Frontend

```bash
cd client
npm run build
```

### Backend

```bash
cd platform-new
npm run build
```

## Notes

- The backend serves the built frontend assets from the `distt` directory by default.
- The project includes deployment-related scripts and PM2 configuration for production use.
- For local development, ensure your environment variables and Docker services are configured correctly before starting the app.

## License

This project is licensed under the ISC license.
