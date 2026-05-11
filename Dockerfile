FROM node:20.11.0
RUN mkdir -p /usr/src/app

WORKDIR /usr/src/app

COPY . .
  
# to avoid proxy issue
RUN npm config set fetch-retry-mintimeout 200000 && npm config set fetch-retry-maxtimeout 500000
RUN npm  cache clear --force
# we need the react app folder (not the build) named "Cooptalite" to be in the root of Nestjs (same level as dockerFile) will install nodemodules for frontEnd and build it
RUN cd ./Cooptalite && npm ci  && npm run build && cd ..
# we need to clear the backEnd folder before build ot avoid "build issue" we will add the front build after building the backEnd 
RUN mv ./Cooptalite /usr/src

# install nodemodules for BackEnd
RUN cd ./ && npm ci  && cd ..

WORKDIR  /usr/src/app/

# build nestApp (backEnd)
RUN npm run prebuild
RUN npm run build

# creating folder that will contain the build of front and adding the build in that folder
RUN mkdir -p /usr/src/app/cooptaliteBuild
RUN cp -r /usr/src/Cooptalite/dist/* /usr/src/app/cooptaliteBuild

EXPOSE 5000

CMD [ "npm", "run", "start:prod" ]
