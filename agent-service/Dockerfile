# Step 1: Use the official Node.js image as the base image
FROM node:20-alpine AS base

# Step 2: Set the working directory inside the container
WORKDIR /usr/src/app

# Step 3: Copy package.json and package-lock.json into the container
COPY package*.json ./

# Step 4: Install only production dependencies for the production stage
FROM base AS production
RUN npm install --production

# Step 5: Install all dependencies (including devDependencies) for the development stage
FROM base AS development
RUN npm install

# Step 6: Copy the source code into the container
COPY . .

# Step 7: Expose the port that the user-service listens on
EXPOSE 8081

# Step 8: Default to production mode
ENV NODE_ENV=production

# Step 9: Set up commands for production and development
# Use build arguments to differentiate between development and production
ARG NODE_ENV=production
CMD ["npm", "start"]