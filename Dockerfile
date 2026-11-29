# ---------------------------------------------------------------
#  Portal Colegio Tesla — imagen de producción (opcional)
#  Etapa 1: compila el frontend de React.
#  Etapa 2: imagen ligera solo con el backend y la carpeta dist/.
# ---------------------------------------------------------------

# ---------- Etapa 1: build del frontend ----------
FROM node:22-alpine AS frontend
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- Etapa 2: servidor ----------
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app

# Solo dependencias de producción del backend
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src/ ./src/
COPY --from=frontend /app/client/dist ./client/dist

# No ejecutar como root
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["node", "src/server.js"]
