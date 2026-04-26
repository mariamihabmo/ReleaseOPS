FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --omit=optional
COPY . .
ENV PORT=8080
EXPOSE 8080
CMD ["npm", "start"]
