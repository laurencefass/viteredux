#!/usr/bin/env tsx

// extract-thunks.ts
import {
  Project,
  SyntaxKind,
  VariableDeclaration,
  Block,
} from "ts-morph";
import path from "path";
import fs from "fs";

interface ExtractedThunk {
  name: string;
  typePrefix: string;
  params: string;
  returnType: string;
  bodyStatements: string;
}

// ----------------- CLI ENTRY -----------------

if (process.argv.length < 3 || !process.argv[2].endsWith(".ts")) {
  console.error("Usage: tsx extract-thunks.ts <thunk-file.ts>");
  process.exit(1);
}

const inputFile = path.resolve(process.argv[2]);
if (!fs.existsSync(inputFile)) {
  console.error(`❌ Input file not found: ${inputFile}`);
  process.exit(1);
}

console.log(`🔎 Reading thunk file: ${inputFile}`);

makeThunkBackup(inputFile);
const thunks = extractThunksFromFile(inputFile);
writeThunkActionsFile(inputFile, thunks);
overrideSourceFile(inputFile, thunks);

// ----------------- CORE LOGIC -----------------

function extractThunksFromFile(filePath: string): ExtractedThunk[] {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  const thunks: ExtractedThunk[] = [];

  source.getVariableDeclarations().forEach((decl: VariableDeclaration) => {
    const init = decl.getInitializerIfKind(SyntaxKind.CallExpression);
    if (!init) return;
    if (init.getExpression().getText() !== "createAsyncThunk") return;

    const typeArgs = init.getTypeArguments();
    const returnType = typeArgs[0]?.getText() ?? "any";
    const typePrefix = init.getArguments()[0]?.getText().replace(/['"]/g, "");
    const name = decl.getName();

    const fn =
      init.getArguments()[1]?.asKind(SyntaxKind.ArrowFunction) ??
      init.getArguments()[1]?.asKind(SyntaxKind.FunctionExpression);

    if (!typePrefix || !fn) return;

    // keep only non-thunkAPI params
    const params = fn.getParameters()
      .filter((p) => {
        const text = p.getText();
        return !/dispatch|getState|thunkAPI/.test(text);
      })
      .map((p) => p.getText())
      .join(", ");

let bodyStatements = "";
const body = fn.getBody();
if (body && body.getKind() === SyntaxKind.Block) {
  const block = body as Block;
  bodyStatements = block.getStatements().map((s) => s.getText()).join("\n");
} else if (body) {
  bodyStatements = `return ${body.getText()};`;
}
    console.log(`➡️ Found thunk: ${name}, typePrefix=${typePrefix}`);
    thunks.push({
      name,
      typePrefix,
      params,
      returnType,
      bodyStatements,
    });
  });

  console.log(`✅ Extracted ${thunks.length} thunks`);
  return thunks;
}

// ----------------- FILE WRITERS -----------------

function writeThunkActionsFile(inputFile: string, thunks: ExtractedThunk[]) {
  const dir = path.dirname(inputFile);
  const base = path.basename(inputFile, ".ts");
  const actionsFile = path.join(dir, `${base}Actions.ts`);

  const lines = thunks.map(
    (t) => `
export const ${t.name}Actions = {
  pending: createAction("${t.typePrefix}/pending"),
  fulfilled: createAction<${t.returnType}>("${t.typePrefix}/fulfilled"),
  rejected: createAction<string>("${t.typePrefix}/rejected"),
};
`
  );

  fs.writeFileSync(
    actionsFile,
    `// ${base}Actions.ts
import { createAction } from "@reduxjs/toolkit";

${lines.join("\n")}
`
  );

  console.log(`📂 Wrote ${actionsFile}`);
}

function overrideSourceFile(filePath: string, thunks: ExtractedThunk[]) {
  const project = new Project({ tsConfigFilePath: path.resolve("tsconfig.json") });
  const source = project.addSourceFileAtPath(filePath);

  const base = path.basename(filePath, ".ts");
  const actionsImport = `./${base}Actions`;

  thunks.forEach((t) => {
    const decl = source.getVariableDeclarationOrThrow(t.name);

    const newText = `
export const ${t.name} = Object.assign(
  (${t.params}) => async (dispatch: AppDispatch, getState: () => RootState) => {
    dispatch(${t.name}Actions.pending());
    try {
      ${t.bodyStatements.replace(
        /return\s+([^;]+);?/,
        "const result = $1;\n      dispatch(" + t.name + "Actions.fulfilled(result));"
      )}
    } catch (err) {
      dispatch(${t.name}Actions.rejected("Something went wrong"));
    }
  },
  ${t.name}Actions
);
`;

    decl.getVariableStatementOrThrow().replaceWithText(newText);
  });

  // Check existing imports
  const imports = source.getImportDeclarations();
  const hasTypes = imports.some((i) =>
    i.getModuleSpecifierValue().includes("@/lib/redux/store")
  );
  const hasActions = imports.some((i) =>
    i.getModuleSpecifierValue().includes(actionsImport)
  );

  let modifiedText = source.getFullText();

  if (!hasActions) {
    modifiedText = modifiedText.replace(
      /import {[^}]+} from "@reduxjs\/toolkit";/,
      (m) =>
        `${m}\nimport { ${thunks
          .map((t) => t.name + "Actions")
          .join(", ")} } from "${actionsImport}";`
    );
  }

  if (!hasTypes) {
    modifiedText =
      `import type { RootState, AppDispatch } from "@/lib/redux/store";\n` +
      modifiedText;
  }

  fs.writeFileSync(filePath, modifiedText);
  console.log(`✏️  Overrode source file: ${filePath}`);
}

// ----------------- BACKUP -----------------

function makeThunkBackup(filePath: string) {
  const backupPath = filePath.replace(/\.ts$/, ".bak.ts");
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`💾 Backup created: ${backupPath}`);
  } else {
    console.log(`ℹ️ Backup already exists: ${backupPath}`);
  }
}
