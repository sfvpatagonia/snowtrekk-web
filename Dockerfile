FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

ARG VITE_API_URL=/api

ENV VITE_API_URL=$VITE_API_URL

# Stay22 affiliate id: public. Empty hides the lodging search form.
ARG VITE_STAY22_AID
ENV VITE_STAY22_AID=$VITE_STAY22_AID

RUN npm run build

RUN npm install -g serve@14.2.8

EXPOSE 3000

CMD ["serve", "-s", "dist", "-l", "3000", "-c", "/app/serve.json"]