# Dockerfile for Blockchain Node
FROM node:18-slim

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY src/ ./src/
COPY candidate/ ./candidate/
COPY ARCHITECTURE.md ./

EXPOSE 3001 6001

CMD ["npm", "run", "dev"]
