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

Only steps 1 and 3 are required. Everything else is optional: do the steps for the pieces the
person wants and skip the rest. Nothing depends on anything else, so adding one later is just
its step again.

| Piece | Step | Needs | Optional extras |
| --- | --- | --- | --- |
| `pr-pane`, `issue-card`, `tab-names` | 2 | `gh` logged in | none |
| `timesheet` | 2 + 4 | a Productive API token | the person runs the token setup |
| `flow-map` | 2 + 5 | nothing | `flow` on the PATH and its skill |
| `metro` | 2 | `lsof` (ships with macOS) | none |
| `agent-todos` mod | 6 | Claude Code | turns on task tools in `~/.claude/settings.json` |
| `wrap` mod | 7 | Claude Code | Engram, only to also save a session summary |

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
   # keep only the plugins the person wants in this list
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

### Learned the hard way

Things that cost time here and will on another Mac.

| Symptom | Cause | Fix |
| --- | --- | --- |
| Every plugin fails with `No such file or directory (os error 2)` | The Herdr server's PATH has no `node` (nvm) | Link node into `~/.local/bin` (step 1), restart the Herdr server |
| A key does nothing after editing `herdr-plugin.toml` | Herdr caches a linked plugin's manifest | `herdr plugin link ./<folder>` again; edits under `src/` need nothing |
| A popup's last action silently does nothing (e.g. `o` opening a URL) | Herdr kills a popup's child processes when it closes | Spawn the helper detached and close only when it exits |
| `/wrap` says unknown command, or `/wrap:wrap` shows up | A plugin's commands get its name in front, and hooks load when Claude starts | `npm run setup` links the command into `~/.claude/commands/`; restart Claude Code. `/unwrap` loads the brief by hand in a session that was already running |
| No todos pane in Claude Code | Claude Code 2.1.x has the task tools off | `agent-todos` setup sets `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` in `~/.claude/settings.json`; restart Claude Code |
| Herdr keys vanished after running the dotfiles installer | Gentleman.Dots copies its base `config.toml` over yours | Keep the file in your dotfiles and set `HERDR_CONFIG_PATH` (see below) |
| `claude -p` from a script burns ~150k tokens | An open stdin pipe makes it read extra context | Close stdin (`stdio: 'ignore'`); timesheet already does |
| `ctrl+shift+p` does nothing | The terminal does not send the kitty keyboard protocol | Use Ghostty or kitty, or bind a free `prefix+` key |

Wrap briefs, the Productive token and plugin state are per machine on purpose: nothing from
`~/.claude/wraps/` or `~/.config/` needs to be copied.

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
