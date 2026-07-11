FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache python3 make g++ # Required to compile native SQLite module
COPY package*.json ./
RUN npm install

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .

EXPOSE 3000
ENV PORT=3000

# Run out of a persistent data directory volume
CMD ["node", "server.js"]