# herdr-plugins

Herdr plugins, one per folder. Each folder has its own `herdr-plugin.toml` and installs on its own.

| Plugin | What it does |
| --- | --- |
| [`pr-pane`](pr-pane/) | A right-side pane with the PRs your agents opened, per session and globally. |
| [`issue-card`](issue-card/) | A floating card for the GitHub issues an agent mentioned on screen. |
| [`tab-names`](tab-names/) | Names each tab after its agent's worktree or branch, e.g. `frn · issue-436`. |
| [`timesheet`](timesheet/) | Drafts the day's Productive time entry from your commits and PRs; publishes on confirm. |
| [`flow-map`](flow-map/) | A live map of a long feature (tree, screens, layers) that every agent on it updates with `flow`. |
| [`metro`](metro/) | The React Native, Expo and Metro servers running on this machine, and a key to stop each. |

Claude Code mods live in [`claude-mods/`](claude-mods/); this repo is also their marketplace:

| Mod | What it does |
| --- | --- |
| [`agent-todos`](claude-mods/agent-todos/) | Shows the session's own todos (now, pending, done) in a pane beside the chat. |
| [`wrap`](claude-mods/wrap/) | `/wrap` saves where the session is; after `/clear` the next session continues from it (`/unwrap` loads it by hand). |

## Install

```sh
herdr plugin install gedu/herdr-plugins/pr-pane
```

While working on one locally, link its folder instead:

```sh
herdr plugin link ./pr-pane
```

## Set up a new Mac

Written so an agent can run it top to bottom. Each step says how to check it worked.

1. **Tools.** Herdr >= 0.9.5, Node >= 20, git, the GitHub CLI and [hunk](https://hunk.dev).

   ```sh
   brew install node gh hunk
   gh auth status --active || gh auth login   # interactive: the person logs in
   herdr --version && node --version && hunk --version
   ```

   The Herdr server runs plugins with `node` from its own PATH, which may not include a version
   manager such as nvm. If `node` only lives under `~/.nvm`, link it into a folder the server
   sees (`~/.local/bin` or `/opt/homebrew/bin`), and link it again after switching versions:

   ```sh
   ln -sf "$(command -v node)" ~/.local/bin/node
   ```

2. **Plugins.** Clone the repo and link each folder, so local edits apply right away:

   ```sh
   git clone https://github.com/gedu/herdr-plugins.git ~/Documents/mine/herdr-plugins
   cd ~/Documents/mine/herdr-plugins
   for p in pr-pane issue-card tab-names timesheet flow-map metro; do herdr plugin link "./$p"; done
   herdr plugin list   # gedu.pr-pane, gedu.issue-card, gedu.tab-names, gedu.timesheet, gedu.flow-map, gedu.metro, all enabled
   ```

   Without a clone, `herdr plugin install gedu/herdr-plugins/<folder>` works too, and
   `herdr plugin update` updates them later.

3. **Keys.** Append each block of [`config/keys.toml`](config/keys.toml) to
   `~/.config/herdr/config.toml` (or the file `$HERDR_CONFIG_PATH` points to), skipping any
   block whose `key` that file already binds. Never replace the file: it holds the person's
   theme, prefix and other keys. Also append [`config/sidebar.toml`](config/sidebar.toml)
   (tab name in white, folder in gray in the agents sidebar) unless the file already has
   `[ui.sidebar.agents]`, and the `[ui.toast]` block from the
   [issue-card README](issue-card/README.md) so its "No issues found" toast shows.

   ```sh
   herdr server reload-config   # expect "status":"applied" and "diagnostics":[]
   ```

   | Key | Does |
   | --- | --- |
   | `ctrl+shift+p` | Toggle the PR panel |
   | `prefix+i` | Issue card for the issues on screen |
   | `prefix+d` | hunk diff of the focused pane's folder |
   | `prefix+t` | Draft and publish the day's Productive time entry |
   | `prefix+m` | Flow map of the feature agents are working on |
   | `prefix+shift+m` | Running Metro servers; `x` stops one |

4. **Timesheet token.** The person creates a Productive API token (Settings → API integrations)
   and runs this themselves, so the token never passes through an agent or the repo:

   ```sh
   cd ~/Documents/mine/herdr-plugins/timesheet && npm run setup -- --org 52239
   ```

   It asks for the token hidden, checks it against Productive, and saves it with mode 600.
   Details: [timesheet/README.md](timesheet/README.md#setup).

5. **Flow map.** Put `flow` on the PATH and give agents the skill (symlinks into this checkout):

   ```sh
   cd ~/Documents/mine/herdr-plugins/flow-map && npm run setup
   ```

6. **Claude Code todos pane.** Install the `agent-todos` mod and turn on Claude Code's task
   tools (it backs up `~/.claude/settings.json` first), then restart Claude Code:

   ```sh
   cd ~/Documents/mine/herdr-plugins/claude-mods/agent-todos && npm run setup
   ```

7. **Claude Code `/wrap`.** Install the plugin and link the command, then restart Claude Code:

   ```sh
   cd ~/Documents/mine/herdr-plugins/claude-mods/wrap && npm run setup
   ```

### A key does nothing

Check the plugin's last runs:

```sh
herdr plugin log list   # each run with its status and error
```

`No such file or directory (os error 2)` on every plugin means the Herdr server cannot find
`node`: see the nvm note in step 1.

### Where the config lives

`~/.config/herdr/config.toml` comes from Gentleman.Dots, which copies its base version over
it when run with herdr selected (it keeps a backup). Herdr has no `include`, so keep the whole
file in your dotfiles and point Herdr at it, which `gentleman.dots` never touches:

```sh
export HERDR_CONFIG_PATH=~/dotfiles/herdr/config.toml   # in ~/.zshrc
```

Do not carry these over; they are per machine and Herdr rebuilds them: `plugins.json`
(absolute paths), `session.json`, `session-snapshots/`, logs, sockets, and plugin state in
`~/.local/state/herdr/plugins/`.
