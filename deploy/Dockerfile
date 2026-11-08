# Production container for Something in the Static.
#
# Root deployment:
#   docker build -t something-in-the-static .
#   docker run --rm -p 8080:80 something-in-the-static
#
# Subpath deployment:
#   docker build --build-arg BASE_PATH=/aetheria/ -t aetheria .
#   # Put a reverse proxy in front of it that forwards /aetheria/ here.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG BASE_PATH=/
ENV BASE_PATH=${BASE_PATH}
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
