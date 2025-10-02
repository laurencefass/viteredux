#!/usr/bin/env node
import madge from "madge";
import path from "path";

async function run() {
  const [inputPath, mode] = process.argv.slice(2);

  if (!inputPath || !mode) {
    console.error("Usage: node madge-run.js <path> <type>");
    process.exit(1);
  }

  const cwd = process.cwd();
  const fullPath = path.resolve(cwd, inputPath);

  console.log("=== madge-run debug ===");
  console.log("cwd:", cwd);
  console.log("inputPath:", inputPath);
  console.log("fullPath:", fullPath);
  console.log("mode:", mode);

const result = await madge(fullPath, {
  baseDir: cwd,
  tsConfig: "./tsconfig.json",
  fileExtensions: ["ts", "tsx"],
  excludeRegExp: [/\.d\.ts$/],
  detectiveOptions: {
    "ts": {
      "skipTypeImports": true
    },
    "tsx": {
      "skipTypeImports": true
    }
  }
});

  console.log("madge config:", {
    baseDir: cwd,
    tsConfig: path.resolve(cwd, "tsconfig.json"),
    extensions: ["ts", "tsx"]
  });

  switch (mode) {
    case "obj":
      console.log(result.obj());
      break;
    case "warnings":
      console.log(result.warnings());
      break;
    case "circular":
      console.log(result.circular());
      break;
    case "circularGraph":
      console.log(result.circularGraph());
      break;
    case "orphans":
      console.log(result.orphans());
      break;
    case "leaves":
      console.log(result.leaves());
      break;
    case "dot":
      console.log(await result.dot());
      break;
    default:
      console.error(`Unknown type: ${mode}`);
      process.exit(1);
  }
}

run();
