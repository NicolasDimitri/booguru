# ==============================================================================
# Dockerfile de produção — build otimizado multi-stage.
# Não é usado pelo deploy na Vercel (que builda nativamente), mas é útil
# para rodar a aplicação em qualquer outro host compatível com Docker, ou
# para validar o build de produção localmente.
# ==============================================================================

# ---------- Stage 1: build ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

# ---------- Stage 2: servidor estático ----------
FROM nginx:1.27-alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
