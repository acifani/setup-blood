# setup-blood

Install [Blood](https://github.com/anomalyco/blood) in GitHub Actions.

```yaml
steps:
  - uses: actions/checkout@v7
  - uses: acifani/setup-blood@v1
    with:
      blood-version: 0.0.23
  - run: blood test
```

If your project uses packages, run `blood pkg fetch` before `blood test`.

## Choose a version

Blood is in pre-alpha, and any release can break your code. Use an exact version, either in the workflow as above or in your project.

To keep it in your project, add a `toolchain` field to `workspace.blood` or `package.blood`:

```
Package {
    name: "app"
    toolchain: "0.0.23"
}
```

The action then needs no inputs:

```yaml
- uses: acifani/setup-blood@v1
```

If that file isn't at the root of your repository, pass its path:

```yaml
- uses: acifani/setup-blood@v1
  with:
    blood-version-file: app/package.blood
```

To try your project on the newest release, use `latest`. The action also installs the latest release if you don't choose a version anywhere.

```yaml
- uses: acifani/setup-blood@v1
  with:
    blood-version: latest
```

## Cache packages

If your project has a `package.lock` file, the action caches the packages that `blood pkg fetch` downloads. The next run restores them, and `blood pkg fetch` then has nothing to download. When `package.lock` or the Blood version changes, the action makes a new cache.

By default, it looks for `package.lock` files in the whole repository. To use only one of them, pass its path:

```yaml
- uses: acifani/setup-blood@v1
  with:
    cache-dependency-path: app/package.lock
```

To turn caching off, set `cache` to `false`.

## Choose a runner

| Runner                              | Works                                                            |
| ----------------------------------- | ---------------------------------------------------------------- |
| `ubuntu-latest`, `ubuntu-24.04-arm` | Yes                                                              |
| `macos-latest`                      | Yes. For WebAssembly builds, run `brew install llvm lld` first.  |
| `windows-latest`                    | Yes, from Blood 0.0.21. Blood's Windows support is experimental. |
| `ubuntu-22.04`                      | No. Its Clang is older than version 16, which Blood needs.       |
| Intel Macs, Windows on Arm          | No. Blood has no builds for them.                                |

## See errors in pull requests

GitHub shows compiler errors and failed tests next to the line that caused them. This works when your Blood project is at the root of your repository.

## Use the installed version in later steps

The action has these outputs:

- `blood-version` is the installed version, such as `0.0.23`.
- `blood-path` is the folder of the `blood` executable.
- `cache-hit` is `true` if the packages came from the cache.

```yaml
- uses: acifani/setup-blood@v1
  id: blood
- run: echo "Tested with Blood ${{ steps.blood.outputs.blood-version }}"
```

## Security

The action checks each download against the SHA-256 checksum in Blood's release. It needs no token or permissions.

GitHub runs the files in [`dist`](dist), which are built from [`src`](src) and GitHub's official [`@actions` packages](https://github.com/actions/toolkit). Each change to this repository is tested to confirm that `dist` matches the source. You can check it yourself with `npm ci && npm run build && git diff --stat`, which prints nothing if they match.

To make sure that code never changes, replace `v1` with a full commit SHA.

## Contributing

You need Node.js 24.

```sh
npm ci
npm test
npm run check # formatting, lint and types
npm run fix   # fixes formatting and lint
```

After you change `src`, run `npm run build` and commit `dist` too. The checks on your pull request fail if you forget.
