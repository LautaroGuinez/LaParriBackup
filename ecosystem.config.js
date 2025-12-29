module.exports = {
  apps: [
    {
      name: "parrideleo-frontend",
      script: "./node_modules/next/dist/bin/next",
      args: "start",
      cwd: "C:/Webapps/laparrideleo/studio",
      env: {
        NODE_ENV: "production",
        PORT: 3000
      }
    }
  ]
};
