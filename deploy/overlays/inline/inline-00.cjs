const fs = require("node:fs");

const path = "packages/web/src/utils/computerSetupCommand.ts";
let source = fs.readFileSync(path, "utf8");

function replace(before, after) {
  if (source.split(before).length !== 2) throw new Error(`Expected one match in ${path}: ${before}`);
  source = source.replace(before, () => after);
}

replace('  const commandServerUrl = deploymentEnv === "production"',
  `  const selfHostedProfile = import.meta.env?.VITE_SELF_HOSTED_COMPUTER_PROFILE === "true";
  const selfHostedUrl = import.meta.env?.VITE_API_URL?.trim().replace(/\\/+$/, "") || serverUrl;
  if (selfHostedProfile && (!selfHostedUrl || isDefaultComputerServerUrl(selfHostedUrl))) return null;

  const commandServerUrl = selfHostedProfile
    ? selfHostedUrl
    : deploymentEnv === "production"`);

replace('  if (deploymentEnv && ISOLATED_DEPLOYMENT_ENVS.has(deploymentEnv)) {',
  `  if (selfHostedProfile || (deploymentEnv && ISOLATED_DEPLOYMENT_ENVS.has(deploymentEnv))) {`);

replace('      const home = `$env:USERPROFILE\\\\.raft-computer-${slug}`;',
  '      const home = selfHostedProfile ? `$env:USERPROFILE\\\\.raft-selfhosted` : `$env:USERPROFILE\\\\.raft-computer-${slug}`;');

const windowsBinary = '      const binary = `& "$env:RAFT_COMPUTER_INSTALL_DIR\\\\raft-computer.exe"`;';
replace(windowsBinary, windowsBinary + `
      const run = (command: string) => selfHostedProfile
        ? '& { $raftHomeBefore = $env:RAFT_HOME; $raftInstallBefore = $env:RAFT_COMPUTER_INSTALL_DIR; $raftBinaryBefore = $env:RAFT_COMPUTER_BINARY; $raftVersionBefore = $env:RAFT_COMPUTER_VERSION; try { '
          + environment + ' $env:RAFT_COMPUTER_BINARY = "$env:RAFT_COMPUTER_INSTALL_DIR\\\\raft-computer.exe"; '
          + command + ' } finally { $env:RAFT_HOME = $raftHomeBefore; $env:RAFT_COMPUTER_INSTALL_DIR = $raftInstallBefore; $env:RAFT_COMPUTER_BINARY = $raftBinaryBefore; $env:RAFT_COMPUTER_VERSION = $raftVersionBefore } }'
        : environment + " " + command;`);

// Each lifecycle action also has a POSIX sibling. Only wrap the Windows return block.
const windowsEnd = source.indexOf('    const home = `$HOME/.raft-computer-');
if (windowsEnd < 0) throw new Error('Expected upstream POSIX branch');
const windowsBlock = source.slice(0, windowsEnd);
const windowsAction = /^(\s*\w+: )`\$\{environment\} ([^\n`]+)`,/gm;
if ([...windowsBlock.matchAll(windowsAction)].length !== 9) throw new Error('Expected nine Windows actions');
source = windowsBlock.replace(windowsAction, '$1run(`$2`),') + source.slice(windowsEnd);

replace('    const home = `$HOME/.raft-computer-${slug}`;',
  '    const home = selfHostedProfile ? `$HOME/.raft-selfhosted` : `$HOME/.raft-computer-${slug}`;');
replace('    const environment = `RAFT_HOME="${home}" RAFT_COMPUTER_INSTALL_DIR="${home}/bin"`;',
  '    const environment = `RAFT_HOME="${home}" RAFT_COMPUTER_INSTALL_DIR="${home}/bin"`\n'
  + '      + (selfHostedProfile ? ` RAFT_COMPUTER_BINARY="${home}/bin/raft-computer"` : "");');

fs.writeFileSync(path, source);
