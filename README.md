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

The action has two outputs: `blood-version`, such as `0.0.23`, and `blood-path`, the folder of the `blood` executable.

```yaml
- uses: acifani/setup-blood@v1
  id: blood
- run: echo "Tested with Blood ${{ steps.blood.outputs.blood-version }}"
```

## Security

The action checks each download against the SHA-256 checksum in Blood's release. It needs no token or permissions.

It has no dependencies and no build step. GitHub runs the files in [`src`](src) as they are, so you can read everything it does there. To make sure that code never changes, replace `v1` with a full commit SHA.

## Contributing

You need Node.js 24.

```sh
npm ci
npm test
npm run check # formatting, lint and types
npm run fix   # fixes formatting and lint
```

GitHub runs `src/main.ts` without installing npm packages, so the code in `src` can only import from Node.js.
