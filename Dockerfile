# ==============================================================================
# STAGE 1: Build do Front-end (React 18 + Vite + TypeScript)
# ==============================================================================
FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend

# Copia manifestos de dependência para aproveitar cache de camadas do Docker
COPY frontend/package*.json ./
RUN npm ci

# Copia o código-fonte do front-end
COPY frontend/ ./

# Variáveis de build do Vite (por padrão usa o proxy reverso interno do Nginx na mesma origem)
ARG VITE_API_URL=/api/v1
ARG VITE_SOCKET_URL=/
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_SOCKET_URL=${VITE_SOCKET_URL}

# Executa checagem de tipos (tsc -b) e gera o bundle otimizado em /app/frontend/dist
RUN npm run build

# ==============================================================================
# STAGE 2: Build do Back-end (Node.js + Express + Prisma + TypeScript)
# ==============================================================================
FROM node:22-alpine AS backend-build

RUN apk add --no-cache openssl

WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci

COPY backend/prisma ./prisma/
RUN npx prisma generate

COPY backend/tsconfig.json ./
COPY backend/src ./src/

# Compila TypeScript (src/ e prisma/seed.ts) para JavaScript em /app/backend/dist
RUN npm run build

# ==============================================================================
# STAGE 3: Runner do Back-end (API REST + Socket.IO + Motor de Ocupação)
# ==============================================================================
FROM node:22-alpine AS api

# openssl é requerido pelo Prisma Client em Alpine; tzdata garante America/Sao_Paulo
RUN apk add --no-cache openssl tzdata

ENV NODE_ENV=production
ENV TZ=America/Sao_Paulo
ENV PORT=3333

WORKDIR /app/backend

COPY backend/package*.json ./
# Instala apenas dependências de produção + CLI do Prisma para sincronizar o schema na subida
RUN npm ci --omit=dev && npm install --no-save prisma@^6.5.0 && npm cache clean --force

# Copia o schema do Prisma, o Prisma Client gerado e o código compilado do Stage 2
COPY --from=backend-build /app/backend/prisma ./prisma/
COPY --from=backend-build /app/backend/node_modules/.prisma ./node_modules/.prisma/
COPY --from=backend-build /app/backend/node_modules/@prisma ./node_modules/@prisma/
COPY --from=backend-build /app/backend/dist ./dist/

EXPOSE 3333

# Sincroniza o schema no PostgreSQL, executa o seed oficial se o banco estiver vazio e inicia a API
CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"${AUTO_SEED:-true}\" = \"true\" ]; then node -e \"const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.user.count().then(c => { p.\\$disconnect(); process.exit(c === 0 ? 0 : 1); }).catch(() => process.exit(1));\" && node dist/prisma/seed.js || true; fi && node dist/src/server.js"]

# ==============================================================================
# STAGE 4: Runner Web / Entrada Principal (Nginx + SPA + Reverse Proxy Interno)
# ==============================================================================
FROM nginx:stable-alpine AS web

RUN apk add --no-cache tzdata
ENV TZ=America/Sao_Paulo

# Remove a configuração default original e aplica o nginx.conf otimizado (Gzip + SPA + Proxy)
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia apenas os estáticos compilados no Stage 1
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

