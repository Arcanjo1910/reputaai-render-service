FROM mcr.microsoft.com/playwright:v1.47.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

ENV PORT=4000
ENV RENDER_CONCURRENCY=1

EXPOSE 4000

CMD ["node", "server.js"]
