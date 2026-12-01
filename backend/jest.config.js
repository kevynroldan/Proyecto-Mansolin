module.exports = {
  testEnvironment: "node",
  collectCoverageFrom: ["src/**/*.js"],
  reporters: [
    "default",
    [
      "jest-html-reporter",
      {
        pageTitle: "Informe de pruebas ManSys",
        outputPath: "reports/informe-pruebas.html",
      },
    ],
  ],
};
