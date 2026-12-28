# Ultimate Devotional: fastlane (iOS)

This folder releases the live iOS app **The Ultimate Devotional**
(`com.rsb.ultimatedevotional`, team `H3B2T87NY7`) to App Store Connect. It is
kept minimal for the 1.2.1 hotfix, which ships from this repository.

**This repository is public.** Credentials live only in a file outside it
(`UD_FASTLANE_ENV`, default `~/.config/ultimate-devotional/fastlane.env`, mode
600). `.gitignore` excludes `.env` files, key files (`*.p8`, `*.p12`,
`*.mobileprovision`) and build output (`*.ipa`, `*.xcarchive`).

## Commands

Run everything from the repository root through `fastlane/run`. It selects
Ruby 3.4.11 and this folder's Gemfile.

| Command | What it does | Changes anything? |
|---|---|---|
| `fastlane/run ios status [version:1.2.1]` | App Store record, versions, TestFlight builds, next build number | No |
| `fastlane/run ios build version:1.2.1 build:1` | Archives and exports an App Store-signed IPA and stores it with its SHA-256 | Local files only |
| `fastlane/run ios beta ipa:<file> sha256:<hex> version:1.2.1 build:1 [dry_run:true]` | Uploads that exact IPA to TestFlight (internal testing; no external review) | TestFlight |
| `fastlane/run ios submit version:1.2.1 build:1 release_notes:<file> uses_encryption:false idfa:false third_party_content:false confirm:"submit 1.2.1 (1) for review" [dry_run:true]` | Submits a processed build for App Store review, with manual release after approval | App Store review |

## Safeguards

- **Identity.** The bundle ID must be `com.rsb.ultimatedevotional` in the Xcode project and in the IPA.
- **Repository and branch.** origin must be `RemnantPublications/Ultimate-Devotional-App`. Builds run only on `fix/ios-1.2.1-hotfix` or `release/ios-x.y.z`.
- **Clean, pushed tree.** Builds refuse any modified, staged or untracked file, and HEAD must equal the pushed origin branch.
- **Expected versions.**
  - `version:` and `build:` must match the Xcode project (nothing is bumped automatically).
  - The version must be above the live App Store version and still open for builds.
  - The build number must not already be used on App Store Connect.
- **Signing.**
  - Before building, the lane checks for the Apple Distribution certificate and the installed `iOS Team Store Provisioning Profile: com.rsb.ultimatedevotional`.
  - After building, the IPA must pass `codesign --verify --deep --strict`.
  - It must be signed by Apple Distribution for the team, with the App Store profile.
  - It must not carry `get-task-allow` (debugging).
  - Push must be set to production.
- **CocoaPods.** `ios/Pods` must match `Podfile.lock`. The lane never runs `pod install` itself.
- **Artifacts.**
  - IPAs are copied to `~/UltimateDevotional-Artifacts/ios/<version>-<build>-<commit>/`, with `SHA256SUMS`, a build-info file and the dSYMs, and never overwritten.
  - `beta` takes an existing IPA and needs its exact SHA-256.
- **Submission.**
  - `submit` needs the exact `confirm:` phrase.
  - It needs explicit export-compliance, IDFA and third-party-content answers.
  - It needs a VALID, unexpired build.
  - It sends only the release notes: no other metadata and no screenshots.
  - It never releases automatically.

## One-time setup

Done on the release Mac on 2026-12-24 (steps 1–3); repeat them on any other Mac.

1. **Install the gems.** This creates `fastlane/Gemfile.lock` and about 92 MB in `fastlane/vendor/`, which is git-ignored.
   ```sh
   cd fastlane && RBENV_VERSION=3.4.11 BUNDLE_GEMFILE=$PWD/Gemfile bundle install && cd ..
   ```
   `fastlane/Gemfile.lock` is committed (fastlane 2.241.2); the lanes use only this folder's gems.
2. **Create the credential file** from `fastlane/.env.example`, reusing the Bible's App Store Connect API key by path, then `chmod 600` it.
3. **For `build`:**
   - Use a clean checkout of the release branch with `cd ios && pod install` done.
   - `NODE_OPTIONS=--openssl-legacy-provider` is set by the lane.

## Safeguard tests (offline)

```sh
RBENV_VERSION=3.4.11 BUNDLE_GEMFILE=$PWD/fastlane/Gemfile bundle exec ruby fastlane/test/safeguards_test.rb
```

These tests run the real lanes but cannot reach a store:
- Network sockets are blocked.
- Every action that builds, uploads or submits is replaced by a recorder.
- The store snapshots are fixtures.
- No real credential is loaded.

They check each refusal, and the exact options sent when a lane proceeds: TestFlight only for `beta`; for `submit`, release notes only and manual release.
