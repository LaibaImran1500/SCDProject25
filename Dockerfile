# Dockerfile - FIXED VERSION
FROM node:18-alpine

# Install perl (required for readline-sync in Docker)
RUN apk add --no-cache perl

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Create required directories
RUN mkdir -p backups data

# Set environment to non-interactive
ENV NODE_ENV=production

# Start the application with stdin open
CMD ["node", "main.js"]
