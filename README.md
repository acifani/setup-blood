# setup-blood

[![Check dist/](https://github.com/acifani/setup-blood/actions/workflows/check-dist.yml/badge.svg)](https://github.com/acifani/setup-blood/actions/workflows/check-dist.yml)
[![Validate](https://github.com/acifani/setup-blood/actions/workflows/validate.yml/badge.svg)](https://github.com/acifani/setup-blood/actions/workflows/validate.yml)

This action sets up a [Blood](https://github.com/anomalyco/blood) environment for GitHub Actions. It:

- downloads a version of Blood, checks it against the checksum in its release, and adds it to the PATH
- caches the packages your project depends on
- shows compiler errors and failed tests as annotations on your code, if your project is at the root of the repository

## Usage

```yaml
steps:
  - uses: actions/checkout@v7
  - uses: acifani/setup-blood@v1
    with:
      blood-version: '0.0.22'
  - run: blood check
  - run: blood test
```

Blood is pre-alpha and any release can break your code, so it is best to use an exact version.

If your project depends on packages, run `blood pkg fetch` before the other commands. It reuses the cached packages.

### Use the version your project pins

Without `blood-version`, the action uses the version in the `toolchain` field of the `workspace.blood` or `package.blood` file at the root of your repository. If there is no pin, it uses the latest release.

```yaml
steps:
  - uses: actions/checkout@v7
  - uses: acifani/setup-blood@v1
```

If your project is in a subfolder, point `blood-version-file` to it:

```yaml
steps:
  - uses: actions/checkout@v7
  - uses: acifani/setup-blood@v1
    with:
      blood-version-file: app/package.blood
```

### Test on several platforms and versions

```yaml
jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
        blood: ['0.0.22', 'latest']
    steps:
      - uses: actions/checkout@v7
      - uses: acifani/setup-blood@v1
        with:
          blood-version: ${{ matrix.blood }}
      - run: blood test
```

## Inputs

| Input                   | Description                                                       | Default                                                            |
| ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| `blood-version`         | An exact version, such as `0.0.22`, or `latest`.                  | The version your project pins, or `latest`                         |
| `blood-version-file`    | The `workspace.blood` or `package.blood` file to read a pin from. | `workspace.blood` or `package.blood` at the root of the repository |
| `cache`                 | Whether to cache the packages your project depends on.            | `true`                                                             |
| `cache-dependency-path` | The `package.lock` files that the cache depends on, as a pattern. | `**/package.lock`                                                  |

## Outputs

| Output          | Description                                      |
| --------------- | ------------------------------------------------ |
| `blood-version` | The installed version.                           |
| `blood-path`    | The folder that holds the `blood` executable.    |
| `cache-hit`     | Whether the packages were restored from a cache. |

The action also sets `BLOOD_TOOLCHAIN=local`, so that `blood` always runs the installed version, even if your project pins another one.

## Supported runners

The action is tested on `ubuntu-latest`, `ubuntu-24.04-arm`, `macos-latest` and `windows-latest`.

- **Clang:** Blood needs version 16 or later to build programs. `ubuntu-22.04` has an older one.
- **WebAssembly on macOS:** run `brew install llvm lld` first, because the runners have no `wasm-ld`.
- **Windows:** Blood's support is experimental and starts with version `0.0.21`.
- **Not supported:** Blood has no builds for Intel Macs or Windows on Arm.

## Development

```sh
npm ci
npm test
npm run build
```

GitHub runs the compiled code in `dist/`, so commit it together with your changes to `src/`.

## License

[MIT](LICENSE)
