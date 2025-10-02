// madge.config.mjs
import madge from 'madge';

// First CLI arg after `node madge.config.mjs`
const pathArg = process.argv[2] || './src';

const run = async () => {
  try {
    const res = await madge(pathArg, {
      fileExtensions: ['ts', 'tsx'],
      tsConfig: './tsconfig.json',
      excludeRegExp: [/\.d\.ts$/],
      dependencyFilter: (dep) => {
            console.log(dep);
            return !dep.isTypeOnly; 
        }
    });

    const circular = res.circular();

    if (circular.length === 0) {
      console.log(`✅ No circular dependencies found in ${pathArg}`);
    } else {
      console.log(`❌ Circular dependencies in ${pathArg}:`);
      circular.forEach((cycle, i) => {
        console.log(`${i + 1}. ${cycle.join(' -> ')}`);
      });
    }
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
