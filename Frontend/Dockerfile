ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine

WORKDIR /app

ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL

COPY package.json pnpm-lock.yaml ./

RUN apk add --no-cache \
    libc6-compat \
    build-base \
    curl \
    git

RUN npm install -g @pnpm/exe@9.15.0

RUN pnpm install --frozen-lockfile

COPY . .

RUN addgroup -S -g 1001 nodejs \
    && adduser -S -u 1001 -G nodejs react \
    && chown -R react:nodejs /app

USER react

EXPOSE 4173
ENV PORT 4173

CMD ["sh", "-c", "pnpm build && pnpm preview --host"]
