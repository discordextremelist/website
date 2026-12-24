# syntax=docker/dockerfile:1.4
# NOTE: You should have made a settings.json file before running docker compose.
ARG NODE_VERSION="26-alpine"
FROM node:${NODE_VERSION}
# Copy to-be-compiled files to container filesystem
COPY . /opt/del
# Set new working dir
WORKDIR /opt/del
# Run apt update & add needed packages
RUN apk update && \
    apk add git ca-certificates
# Install the pnpm version package.json asks for
RUN npm i -g $(node -p 'require("./package.json").packageManager')
# Install node modules
RUN CI=true pnpm i
# Start the process within the container
CMD ["pnpm", "start"]
