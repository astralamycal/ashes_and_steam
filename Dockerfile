FROM node:24-alpine AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run db:generate

FROM dependencies AS backend

COPY server.ts ./
COPY src ./src

ENV PATH="/app/node_modules/.bin:${PATH}"
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

USER node

CMD ["./node_modules/.bin/tsx", "server.ts"]

FROM dependencies AS frontend-build

COPY index.html vite.config.ts tsconfig*.json server.ts ./
COPY src ./src
COPY public ./public
COPY tests ./tests
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run build

FROM nginx:alpine AS frontend

COPY --from=frontend-build /app/dist /usr/share/nginx/html

RUN printf '%s\n' \
    'server {' \
    '    listen 80;' \
    '    server_name _;' \
    '    root /usr/share/nginx/html;' \
    '    index index.html;' \
    '    location /api/ {' \
    '        proxy_pass http://backend:3000;' \
    '        proxy_http_version 1.1;' \
    '        proxy_set_header Host $host;' \
    '        proxy_set_header X-Real-IP $remote_addr;' \
    '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;' \
    '        proxy_set_header X-Forwarded-Proto $scheme;' \
    '    }' \
    '    location /ws {' \
    '        proxy_pass http://backend:3000/ws;' \
    '        proxy_http_version 1.1;' \
    '        proxy_set_header Upgrade $http_upgrade;' \
    '        proxy_set_header Connection "upgrade";' \
    '        proxy_set_header Host $host;' \
    '    }' \
    '    location / {' \
    '        try_files $uri $uri/ /index.html;' \
    '    }' \
    '}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
