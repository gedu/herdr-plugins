# metro

A popup with every React Native, Expo and Metro server running on this machine, from any tab,
window or terminal, and a key to stop each one.

```
 Metro servers · 2 running

 ▸ :8081   react-native  my-app                         3h 2m  pid 5000
   :8082   expo          frn · feature-585                12m  pid 3013

 j/k move   x stop   r refresh   q close
```

## Use

`prefix+shift+m` opens it. `x` asks before stopping the selected server; `y` confirms. The list
refreshes every 2 seconds.

## How it finds and stops them

| Step | What it does |
| --- | --- |
| Find | Processes listening on a TCP port (`lsof`) whose command line is `react-native … start`, `expo … start` or Metro's CLI. Any port, not only 8081. |
| Project | The server's working folder. Inside `<repo>-worktrees/<name>` it shows `repo · name`. |
| Stop | ctrl+c to the server's job (its process group: yarn or pnpm, Metro and its workers), then SIGTERM, then SIGKILL, 3 seconds apart. When the group is led by a shell, only the server gets the signals, so the shell survives. |

## Install

```sh
herdr plugin link ./metro
```

Then append the `prefix+shift+m` block of [`config/keys.toml`](../config/keys.toml) to your
Herdr config and run `herdr server reload-config`.

## Test

```sh
npm test
```
