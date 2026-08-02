FROM node:22-alpine AS base
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./

FROM base AS dependencies
RUN npm ci

FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY tsconfig*.json ./
COPY eslint.config.mjs ./
COPY src ./src
RUN npm run build

FROM base AS production
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 5000
CMD ["node", "dist/index.js"]
