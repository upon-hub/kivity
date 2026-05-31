# Kivity MCP Server — container image
# Build:  docker build -t kivity-mcp .
# Run:    docker run --rm -i --env-file .env kivity-mcp
#   (-i is required: the server speaks MCP over stdio.)

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=build /app/dist ./dist
# stdio transport: keep STDIN open with `docker run -i`.
ENTRYPOINT ["node", "dist/index.js"]
