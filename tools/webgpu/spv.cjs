const compiler = require('@webgpu/glslang')();
const fs = require('fs');
for (const file of process.argv.slice(2)) {
  const stage = file.endsWith('.vert') ? 'vertex' : 'fragment';
  const words = compiler.compileGLSL(fs.readFileSync(file,'utf8'),stage);
  fs.writeFileSync(file+'.spv', Buffer.from(words.buffer));
}
