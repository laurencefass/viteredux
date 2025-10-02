#!/usr/bin/env tsx

// extract-actions.ts
import {
  Project,
  SyntaxKind,
  PropertyAssignment,
  ObjectLiteralExpression,
  MethodDeclaration,
  PropertyAssignment as TsPropertyAssignment,
} from "ts-morph";
import path from "path";
import fs from "fs";

interface ExtractedAction {
  name: string;
  type: string;
  payloadType?: string;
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

const actions = extractActionsFromSlice(inputFile);
writeActionsFile(inputFile, actions);

// ----------------- CORE LOGIC -----------------

function extractActionsFromSlice(filePath: string): ExtractedAction[] {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  // find createSlice call
  const createSliceCall = source
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((c) => c.getExpression().getText() === "createSlice");
  if (!createSliceCall) throw new Error("❌ No createSlice call found.");

  const arg = createSliceCall.getArguments()[0];
  if (!arg?.isKind(SyntaxKind.ObjectLiteralExpression))
    throw new Error("❌ Unexpected createSlice argument.");

  const props = arg.getProperties();

  // slice name
  const nameProp = props.find(
    (p): p is TsPropertyAssignment =>
      p.isKind(SyntaxKind.PropertyAssignment) && p.getName() === "name"
  );
  const sliceName = nameProp?.getInitializer()?.getText()?.replace(/['"]/g, "");
  if (!sliceName) throw new Error("❌ Could not resolve slice name.");
  console.log(`✅ Slice name: ${sliceName}`);

  // reducers
  const reducersProp = props.find(
    (p): p is TsPropertyAssignment =>
      p.isKind(SyntaxKind.PropertyAssignment) && p.getName() === "reducers"
  );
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
  return actions;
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
  // Try node text first
  const typeNode = param.getTypeNode();
  if (typeNode) {
    const text = typeNode.getText();
    if (text.startsWith("PayloadAction<")) {
      return text.replace(/^PayloadAction<(.+)>$/, "$1");
    }
  }
  // Fallback to resolved type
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
