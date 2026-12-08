const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const scripts = [
  'structural-resonance/validate.cjs',
  'wave-interference/model-test.cjs',
  'fourier-synthesis/test-model.cjs',
  'linear-transform/test-math.cjs',
  'lorenz-attractor/test-model.cjs',
  'electromagnetic-induction/validate-numerics.cjs',
  'pid-servo/validate-numerics.cjs',
  'heat-diffusion/numerical-test.cjs',
  'truss-lab/numerical-test.cjs',
];

const failures = [];
for (const script of scripts) {
  console.log('\nRunning ' + script);
  const result = spawnSync(process.execPath, [script], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) {
    failures.push(script);
    console.error(script, result.error || result.signal || 'exit ' + result.status);
  }
}
if (failures.length) {
  console.error('Failed numerical checks:', failures.join(', '));
  process.exitCode = 1;
} else {
  console.log('Passed all ' + scripts.length + ' numerical checks.');
}
