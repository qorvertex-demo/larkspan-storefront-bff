# Build context is the PARENT directory, so the contracts repository is visible:
#   docker build -f storefront-bff/Dockerfile -t larkspan/storefront-bff .
FROM node:22-alpine AS build
WORKDIR /src/storefront-bff
COPY storefront-bff/package*.json ./
RUN npm ci
COPY storefront-bff/tsconfig.json ./
COPY storefront-bff/src src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
COPY contracts/graphql /contracts/graphql
COPY contracts/proto /contracts/proto
COPY --from=build /src/storefront-bff/node_modules node_modules
COPY --from=build /src/storefront-bff/dist dist
COPY storefront-bff/package.json .
ENV CONTRACTS_DIR=/contracts NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]
