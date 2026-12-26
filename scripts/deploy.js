// H5 deployment uses OpenSSH host-key verification and never loads backend secrets.
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { gzipSync } = require('node:zlib');

const root = path.resolve(__dirname, '..');
const host = 'chat.misaka12648.eu.org';
const sha = data => createHash('sha256').update(data).digest('hex');
const run = (cmd, args, options) => execFileSync(cmd, args, {
  cwd: root, maxBuffer: 64 * 1024 * 1024, ...options
});
const git = (...args) => run('git', args).toString().trim();
const fetchFile = route => run('curl', ['-fsS', '--retry', '3', '--retry-all-errors', '--max-time', '30', `https://${host}${route}`]);

function origin(mode, version, input) {
  const dir = path.join(os.homedir(), '.ssh');
  const known = process.env.HAPPYCHAT_KNOWN_HOSTS || path.join(dir, 'known_hosts_magpie_la');
  const key = process.env.HAPPYCHAT_SSH_KEY || path.join(dir, 'cloudcone_magpie_la');
  const records = run('ssh-keygen', ['-lf', known]).toString().trim().split(/\r?\n/);
  const address = process.env.HAPPYCHAT_SSH_HOST || (records.length === 1 && records[0].split(/\s+/)[2]);
  if (!address || !/^[a-zA-Z0-9.-]+$/.test(address)) throw Error('请设置 HAPPYCHAT_SSH_HOST');
  const script = fs.readFileSync(path.join(__dirname, 'publish-h5.py')).toString('base64');
  const command = `python3 -c 'import base64;exec(base64.b64decode("${script}"))' ${host} ${mode} ${version}`;
  return run('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'IdentitiesOnly=yes',
    '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile="${known.replaceAll('\\', '/')}"`,
    '-i', key, `root@${address}`, command], { input, stdio: ['pipe', 'pipe', 'inherit'] }).toString();
}

function release(mode, id) {
  if (!['deploy', 'check', 'verify', 'rollback'].includes(mode)) throw Error('仅支持 npm run deploy、--check、--verify 或指定备份回滚');
  if (mode === 'rollback' && !/^\d{8}T\d{12}Z$/.test(id)) throw Error('请指定发布时输出的回滚 ID');
  let version = id || 'check';
  const files = {};
  if (mode === 'deploy' || mode === 'verify') {
    version = git('rev-parse', 'HEAD');
    if (git('status', '--porcelain') || !git('ls-remote', 'origin', 'refs/heads/main').startsWith(version + '\t')) {
      throw Error('请从干净且已推送到 origin/main 的版本发布');
    }
    if (mode === 'deploy') run(process.platform === 'win32' ? 'cmd.exe' : 'npm', process.platform === 'win32'
      ? ['/d', '/c', 'npm run build'] : ['run', 'build'], { stdio: 'inherit' });
    const dist = path.join(root, 'frontend/dist/build/h5');
    for (const name of fs.readdirSync(dist, { recursive: true })) {
      const file = path.join(dist, name);
      if (!fs.lstatSync(file).isFile()) continue;
      const url = name.split(path.sep).join('/');
      if (!/^(index\.html|(?:assets|static)\/[\w./-]+)$/.test(url)) throw Error(`未识别的产物 ${url}`);
      const data = fs.readFileSync(file);
      files[url] = [sha(data), data.toString('base64')];
    }
    if (!files['index.html'] || git('rev-parse', 'HEAD') !== version || git('status', '--porcelain')) {
      throw Error('构建期间工作区发生变化或缺少入口');
    }
  }
  const report = mode === 'verify' ? origin('check', 'check') : origin(mode, version, gzipSync(JSON.stringify(files)));
  console.log(report.trim());
  if (!report.trim().endsWith(sha(fetchFile('/')))) throw Error('公网首页与源站不一致');
  for (const [name, [expected]] of Object.entries(files)) {
    if (sha(fetchFile('/' + name)) !== expected) throw Error(`公网文件不一致 ${name}`);
  }
  if (JSON.parse(fetchFile('/api/health')).status !== 'ok') throw Error('健康检查失败');
  console.log(`https://${host}/ 公网首页和健康检查通过，逐文件校验 ${Object.keys(files).length} 项`);
}

if (require.main === module) {
  const option = process.argv[2];
  release(!option ? 'deploy' : ['--check', '--verify'].includes(option) ? option.slice(2) : 'invalid');
}
module.exports = release;
