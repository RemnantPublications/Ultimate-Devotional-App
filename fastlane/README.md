fastlane documentation
----

# Installation

Make sure you have the latest version of the Xcode command line tools installed:

```sh
xcode-select --install
```

For _fastlane_ installation instructions, see [Installing _fastlane_](https://docs.fastlane.tools/#installing-fastlane)

# Available Actions

## iOS

### ios status

```sh
[bundle exec] fastlane ios status
```

Read-only: App Store record, versions, TestFlight builds and the next build number. Optional: version:1.2.1

### ios build

```sh
[bundle exec] fastlane ios build
```

Build an App Store-signed IPA from a clean, pushed release branch. Required: version:1.2.1 build:1 (must match the Xcode project). Never uploads.

### ios beta

```sh
[bundle exec] fastlane ios beta
```

Upload an existing, verified IPA to TestFlight (internal testing only). Required: ipa:<path> sha256:<hex> version:1.2.1 build:1. Optional: dry_run:true

### ios submit

```sh
[bundle exec] fastlane ios submit
```

Submit a processed TestFlight build for App Store review (manual release after approval). Required: version:1.2.1 build:1 release_notes:<file> uses_encryption:true|false idfa:true|false third_party_content:true|false confirm:"submit 1.2.1 (1) for review". Optional: dry_run:true

----

This README.md is auto-generated and will be re-generated every time [_fastlane_](https://fastlane.tools) is run.

More information about _fastlane_ can be found on [fastlane.tools](https://fastlane.tools).

The documentation of _fastlane_ can be found on [docs.fastlane.tools](https://docs.fastlane.tools).
