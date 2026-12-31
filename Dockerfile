FROM node:22-bookworm-slim
WORKDIR /home/node
RUN mkdir /home/node/app && chown node:node /home/node/app
WORKDIR /home/node/app
COPY --chown=node:node grand-library/ ./
USER node
EXPOSE 8000
HEALTHCHECK --start-period=10s CMD node -e "fetch('http://127.0.0.1:8000/').then(r=>process.exit(r.ok?0:1))"
CMD ["node","start.mjs","--container"]
