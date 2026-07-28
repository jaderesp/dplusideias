const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const gitDir = path.join(projectRoot, '.git');
const huskyDir = path.join(projectRoot, '.husky');

if (!fs.existsSync(huskyDir)) {
  fs.mkdirSync(huskyDir, { recursive: true });
}

if (!fs.existsSync(gitDir)) {
  console.log('[husky] Repositorio Git nao encontrado. Hooks configurados em .husky, mas nao ativados.');
  process.exit(0);
}

console.log(
  '[husky] Arquivos de hook presentes em .husky. A ativacao via git config nao foi executada automaticamente.',
);
