/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circulars",
      severity: "error",
      comment: "Disallow circular dependencies (ignores type-only edges)",
      from: {},
      to: {
        circular: true,
        dependencyTypesNot: ["type-only"],
      },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: {
      // don’t cruise node_modules
      path: "node_modules",
    },
    exclude: {
      // don’t include .d.ts files
      path: "\\.d\\.ts$",
    },
    // keep output focused
    combinedDependencies: false,
    includeOnly: "^src",
  },
};
