/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-runtime-circulars",
      severity: "error",
      comment: "Reports only runtime circular dependencies",
      from: {},
      to: {
        circular: true,
        dependencyTypes: ["value"], // only include value (runtime) edges
      },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\.d\\.ts$" },
    includeOnly: "^src",
  },
};
