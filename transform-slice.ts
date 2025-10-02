#!/usr/bin/env tsx

//transform-slice.ts
import {
  Project,
  SyntaxKind,
  PropertyAssignment as TsPropertyAssignment,
  MethodDeclaration,
} from "ts-morph";
import path from "path";
import fs from "fs";

interface ExtractedAction {
  name: string;
  type: string;
  payloadType?: string;
}

interface ExtractedSlice {
  sliceName: string; // value of "name" in createSlice
  sliceVar: string;  // identifier like counterSlice
  actions: ExtractedAction[];
}

// ----------------- CLI ENTRY -----------------

if (process.argv.length < 3 || !process.argv[2].endsWith(".ts")) {
  console.error("Usage: tsx extract-actions.ts <slice-file.ts>");
  process.exit(1);
}

const inputFile = path.resolve(process.argv[2]);
if (!fs.existsSync(inputFile)) {
  console.error(`❌ Input file not found: ${inputFile}`);
  process.exit(1);
}

console.log(`🔎 Reading slice file: ${inputFile}`);

makeSliceBackup(inputFile);
const sliceInfo = extractActionsFromSlice(inputFile);
writeActionsFile(inputFile, sliceInfo.actions);
writeActionImportsToSlice(inputFile);
removeReducersFromSlice(inputFile);
removeDestructuredActions(inputFile, sliceInfo.sliceVar);
addExtraReducersToSlice(inputFile, sliceInfo.actions);
moveReducerBodies(inputFile);

// ----------------- CORE LOGIC -----------------

function moveReducerBodies(filePath: string) {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  const createSliceCall = source
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((c) => c.getExpression().getText() === "createSlice");
  if (!createSliceCall) return;

  const arg = createSliceCall.getArguments()[0];
  if (!arg?.isKind(SyntaxKind.ObjectLiteralExpression)) return;

  const extraReducers = arg.getProperty("extraReducers");
  if (!extraReducers || !extraReducers.isKind(SyntaxKind.PropertyAssignment)) return;

  const init = extraReducers.getInitializerIfKind(SyntaxKind.ArrowFunction);
  if (!init) return;

  // load backup
  const backupPath = filePath.replace(/\.ts$/, ".bak.ts");
  const backupProject = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const backupSource = backupProject.addSourceFileAtPath(backupPath);

  const backupReducers = backupSource
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .find((p) => p.getName() === "reducers")
    ?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
  if (!backupReducers) return;

  // build map: actionName -> body text
  const bodyMap: Record<string, string> = {};
  backupReducers.getProperties().forEach((prop) => {
    if (prop.isKind(SyntaxKind.MethodDeclaration)) {
      const name = prop.getName();
      const bodyText = prop.getBody()?.getText() ?? "";
      bodyMap[name] = bodyText;
    } else if (prop.isKind(SyntaxKind.PropertyAssignment)) {
      const name = prop.getName();
      const fn =
        prop.getInitializerIfKind(SyntaxKind.ArrowFunction) ||
        prop.getInitializerIfKind(SyntaxKind.FunctionExpression);
      if (fn) {
        const bodyText = fn.getBody().getText();
        bodyMap[name] = bodyText;
      }
    }
  });

  // now replace TODOs in extraReducers
  init.getDescendantsOfKind(SyntaxKind.CallExpression).forEach((call) => {
    if (call.getExpression().getText().startsWith("builder.addCase")) {
      const argText = call.getArguments()[0]?.getText();
      if (argText?.startsWith("actions.")) {
        const actionName = argText.replace("actions.", "");
        const body = bodyMap[actionName];
        if (body) {
          const arrowFn = call
            .getArguments()[1]
            ?.asKind(SyntaxKind.ArrowFunction);
          if (arrowFn) {
            arrowFn.getBody().replaceWithText(body);
            console.log(`♻️ Reinserted reducer body for ${actionName}`);
          }
        }
      }
    }
  });

  source.saveSync();
}

function extractActionsFromSlice(filePath: string): ExtractedSlice {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  // find slice variable (const mySlice = createSlice(...))
  const varDecl = source
    .getVariableDeclarations()
    .find((v) => v.getInitializer()?.getText().startsWith("createSlice"));
  if (!varDecl) throw new Error("❌ No variable assigned from createSlice found.");
  const sliceVar = varDecl.getName();

  const createSliceCall = varDecl.getInitializerIfKindOrThrow(SyntaxKind.CallExpression);
  const arg = createSliceCall.getArguments()[0];
  if (!arg?.isKind(SyntaxKind.ObjectLiteralExpression))
    throw new Error("❌ Unexpected createSlice argument.");

  const props = arg.getProperties();

  const nameProp = props.find(
    (p): p is TsPropertyAssignment =>
      p.isKind(SyntaxKind.PropertyAssignment) && p.getName() === "name"
  );
  const sliceName = nameProp?.getInitializer()?.getText()?.replace(/['"]/g, "");
  if (!sliceName) throw new Error("❌ Could not resolve slice name.");
  console.log(`✅ Slice name: ${sliceName} (var: ${sliceVar})`);

  const reducersProp = arg.getProperty("reducers") as TsPropertyAssignment | undefined;
  if (!reducersProp) throw new Error("❌ No reducers property found.");

  const reducerObj = reducersProp.getInitializerIfKindOrThrow(
    SyntaxKind.ObjectLiteralExpression
  );

  const actions: ExtractedAction[] = [];
  reducerObj.getProperties().forEach((prop) => {
    if (prop.isKind(SyntaxKind.MethodDeclaration)) {
      actions.push(extractActionFromMethod(prop, sliceName));
    }
    if (prop.isKind(SyntaxKind.PropertyAssignment)) {
      actions.push(extractActionFromProperty(prop, sliceName));
    }
  });

  console.log(`✅ Extracted ${actions.length} actions`);
  return { sliceName, sliceVar, actions };
}

function extractActionFromMethod(
  method: MethodDeclaration,
  sliceName: string
): ExtractedAction {
  const actionName = method.getName();
  let payloadType: string | undefined;

  const params = method.getParameters();
  if (params.length > 1) {
    payloadType = resolvePayloadType(params[1]);
  }

  console.log(`➡️ Method: ${actionName}, payloadType=${payloadType ?? "none"}`);
  return { name: actionName, type: `${sliceName}/${actionName}`, payloadType };
}

function extractActionFromProperty(
  prop: TsPropertyAssignment,
  sliceName: string
): ExtractedAction {
  const actionName = prop.getName();
  let payloadType: string | undefined;

  const fn =
    prop.getInitializerIfKind(SyntaxKind.ArrowFunction) ||
    prop.getInitializerIfKind(SyntaxKind.FunctionExpression);

  if (fn) {
    const params = fn.getParameters();
    if (params.length > 1) {
      payloadType = resolvePayloadType(params[1]);
    }
  }

  console.log(`➡️ Property: ${actionName}, payloadType=${payloadType ?? "none"}`);
  return { name: actionName, type: `${sliceName}/${actionName}`, payloadType };
}

function resolvePayloadType(param: import("ts-morph").ParameterDeclaration): string | undefined {
  const typeNode = param.getTypeNode();
  if (typeNode) {
    const text = typeNode.getText();
    if (text.startsWith("PayloadAction<")) {
      return text.replace(/^PayloadAction<(.+)>$/, "$1");
    }
  }
  const resolved = param.getType().getText();
  if (resolved.startsWith("PayloadAction<")) {
    return resolved.replace(/^PayloadAction<(.+)>$/, "$1");
  }
  return undefined;
}

// ----------------- FILE WRITER -----------------

function writeActionsFile(inputFile: string, actions: ExtractedAction[]) {
  const dir = path.dirname(inputFile);
  const actionsFile = path.join(dir, "actions.ts");

  const actionLines = actions.map((a) =>
    a.payloadType
      ? `export const ${a.name} = createAction<${a.payloadType}>("${a.type}");`
      : `export const ${a.name} = createAction("${a.type}");`
  );

  fs.writeFileSync(
    actionsFile,
    `// actions.ts\nimport { createAction } from "@reduxjs/toolkit";\n\n${actionLines.join(
      "\n"
    )}\n`
  );

  console.log(`📂 Wrote ${actionsFile}`);
}

// ----------------- NEW FUNCTIONS -----------------

function makeSliceBackup(filePath: string) {
  const backupPath = filePath.replace(/\.ts$/, ".bak.ts");
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`💾 Backup created: ${backupPath}`);
  } else {
    console.log(`ℹ️ Backup already exists: ${backupPath}`);
  }
}

function writeActionImportsToSlice(filePath: string) {
  const text = fs.readFileSync(filePath, "utf-8");
  if (text.includes("./actions")) {
    console.log("ℹ️ Slice already imports actions.");
    return;
  }
  const newText = `import * as actions from "./actions";\n` + text;
  fs.writeFileSync(filePath, newText);
  console.log("📥 Added actions import to slice.");
}

function removeReducersFromSlice(filePath: string) {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  const createSliceCall = source
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((c) => c.getExpression().getText() === "createSlice");
  if (!createSliceCall) return;

  const arg = createSliceCall.getArguments()[0];
  if (!arg?.isKind(SyntaxKind.ObjectLiteralExpression)) return;

  const reducersProp = arg.getProperty("reducers");
  if (reducersProp && reducersProp.isKind(SyntaxKind.PropertyAssignment)) {
    const init = reducersProp.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
    if (init) {
      init.getProperties().forEach((p) => p.remove());
      source.saveSync();
      console.log("🧹 Cleared reducers property (left empty {}).");
      return;
    }
  }

  arg.addPropertyAssignment({
    name: "reducers",
    initializer: "{}",
  });
  source.saveSync();
  console.log("➕ Added empty reducers block.");
}

function removeDestructuredActions(filePath: string, sliceVar: string) {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  source.getVariableStatements().forEach((vs) => {
    const init = vs.getDeclarations()[0]?.getInitializer();
    if (init && init.getText().includes(`${sliceVar}.actions`) && vs.isExported()) {
      vs.remove();
      console.log(`🗑️ Removed destructured actions export for ${sliceVar}.`);
    }
  });

  source.saveSync();
}

function addExtraReducersToSlice(filePath: string, actions: ExtractedAction[]) {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  const createSliceCall = source
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((c) => c.getExpression().getText() === "createSlice");
  if (!createSliceCall) return;

  const arg = createSliceCall.getArguments()[0];
  if (!arg?.isKind(SyntaxKind.ObjectLiteralExpression)) return;

  const extraReducersProp = arg.getProperty("extraReducers");
  if (extraReducersProp) {
    console.log("ℹ️ extraReducers already exists.");
    return;
  }

  const builderBody = actions
    .map(
      (a) =>
        `builder.addCase(actions.${a.name}, (state, action${
          a.payloadType ? `: PayloadAction<${a.payloadType}>` : ""
        }) => {\n  // TODO: move reducer logic here\n});`
    )
    .join("\n");

  arg.addPropertyAssignment({
    name: "extraReducers",
    initializer: `(builder) => {\n${builderBody}\n}`,
  });

  source.saveSync();
  console.log("➕ Added extraReducers to slice.");
}
