# Release safeguards shared by the Ultimate Devotional lanes (the same file is in
# the V2 repository and in the iOS hotfix repository).
#
# Nothing here prints a credential: key files are checked by path and mode only,
# and their contents are only ever handed to fastlane / Gradle / Xcode.

require "digest"
require "fileutils"
require "json"
require "open3"
require "time"
require "tmpdir"

module UD
  ROOT = File.expand_path("..", __dir__)
  DEFAULT_ENV_FILE = "~/.config/ultimate-devotional/fastlane.env"
  DEFAULT_ARTIFACTS_DIR = "~/UltimateDevotional-Artifacts"

  module_function

  def ui
    FastlaneCore::UI
  end

  # ---------------------------------------------------------------------------
  # Credentials

  # Loads KEY=VALUE lines from the credential file, which lives outside every
  # repository with mode 600 (UD_FASTLANE_ENV, default
  # ~/.config/ultimate-devotional/fastlane.env). Variables already set in the
  # environment win. Values are never printed.
  def load_env!
    path = File.expand_path(ENV["UD_FASTLANE_ENV"] || DEFAULT_ENV_FILE)
    unless File.file?(path)
      ui.important("No credential file at #{path}; using the current environment only (see fastlane/.env.example)")
      return
    end
    check_secret_location!(path, "UD_FASTLANE_ENV")
    File.foreach(path) do |line|
      line = line.strip
      next if line.empty? || line.start_with?("#")
      key, value = line.split("=", 2)
      next unless key&.match?(/\A[A-Z][A-Z0-9_]*\z/) && value
      value = value.strip.delete_prefix('"').delete_suffix('"')
      ENV[key] = value if ENV[key].to_s.empty?
    end
  end

  def require_env(*keys)
    missing = keys.reject { |k| ENV[k].to_s.strip != "" }
    ui.user_error!("Missing #{missing.join(', ')}; see fastlane/.env.example") unless missing.empty?
  end

  # This checkout and, for a git worktree, the main repository it belongs to.
  def repo_roots
    common = git("rev-parse", "--path-format=absolute", "--git-common-dir")
    [ROOT, File.dirname(common)].map { |p| File.realpath(p) }.uniq
  end

  # A key file must exist, sit outside every repository checkout and be
  # readable only by its owner. Only the path and mode are looked at.
  def check_secret_location!(path, var)
    ui.user_error!("#{var} points to a file that doesn't exist") unless File.file?(path)
    real = File.realpath(path)
    if repo_roots.any? { |root| real.start_with?(root + File::SEPARATOR) }
      ui.user_error!("#{var} must point outside the repository; move the file (for example to ~/.fastlane-keys/) and update the path")
    end
    mode = File.stat(real).mode & 0o777
    return if (mode & 0o077).zero?

    ui.user_error!("#{var} is readable by other users (mode #{format('%o', mode)}); run: chmod 600 \"#{path}\"")
  end

  def require_secret_file!(var)
    require_env(var)
    path = File.expand_path(ENV[var])
    check_secret_location!(path, var)
    path
  end

  # ---------------------------------------------------------------------------
  # Repository state

  def git(*args)
    out, status = Open3.capture2("git", "-C", ROOT, *args)
    ui.user_error!("git #{args.join(' ')} failed") unless status.success?
    out.strip
  end

  def ensure_repository!(expected_slug)
    url = git("remote", "get-url", "origin")
    slug = url[%r{github\.com[:/](.+?)(?:\.git)?/?\z}, 1]
    return slug if slug == expected_slug

    ui.user_error!("This checkout's origin is #{slug || url.sub(/\A.*@/, '')}, expected #{expected_slug}")
  end

  def current_branch
    git("rev-parse", "--abbrev-ref", "HEAD")
  end

  def ensure_branch!(allowed)
    branch = current_branch
    return branch if allowed.any? { |rule| rule.is_a?(Regexp) ? rule.match?(branch) : rule == branch }

    names = allowed.map do |r|
      r.is_a?(Regexp) ? r.source.delete_prefix("\\A").delete_suffix("\\z").gsub("\\d+\\.\\d+\\.\\d+", "x.y.z") : r
    end.join(" or ")
    ui.user_error!("Release builds run only on #{names}; this checkout is on #{branch}")
  end

  # No modified, staged or untracked files (ignored files are fine): a build
  # must contain exactly what is committed.
  def ensure_clean_tree!
    changes = git("status", "--porcelain", "--untracked-files=normal")
    return if changes.empty?

    ui.user_error!("Commit or remove these changes before a release build:\n  #{changes.lines.map(&:strip).join("\n  ")}")
  end

  # The commit being built must already be on origin, so the artifact can be
  # traced back to a pushed commit.
  def ensure_pushed!
    branch = current_branch
    git("fetch", "--quiet", "origin", branch)
    head = git("rev-parse", "HEAD")
    remote = git("rev-parse", "origin/#{branch}")
    ui.user_error!("HEAD #{head[0, 7]} is not the pushed origin/#{branch} (#{remote[0, 7]}); push or pull first") unless head == remote
    head
  end

  # ---------------------------------------------------------------------------
  # Arguments

  def require_version!(value, example = "1.2.1")
    v = value.to_s.strip
    ui.user_error!("Pass version:#{example}") if v.empty?
    ui.user_error!("version '#{v}' must look like #{example}") unless v.match?(/\A\d+\.\d+\.\d+\z/)
    v
  end

  def require_number!(value, name, example)
    v = value.to_s.strip
    ui.user_error!("Pass #{name}:#{example}") if v.empty?
    ui.user_error!("#{name} '#{v}' must be a whole number") unless v.match?(/\A[1-9]\d*\z/)
    v.to_i
  end

  # Production and App Store lanes need the exact confirmation phrase, so they
  # never run by accident or from shell history with other arguments.
  def require_confirmation!(given, expected)
    return if given.to_s == expected

    ui.user_error!("This lane changes what customers receive. To authorize it, pass exactly: confirm:\"#{expected}\"")
  end

  # ---------------------------------------------------------------------------
  # Artifacts

  def artifacts_dir(*parts)
    File.join(File.expand_path(ENV["UD_ARTIFACTS_DIR"] || DEFAULT_ARTIFACTS_DIR), *parts)
  end

  def sha256(path)
    Digest::SHA256.file(path).hexdigest
  end

  def require_artifact!(path, expected_sha, ext)
    ui.user_error!("Pass the artifact, e.g. #{ext.delete('.')}:/path/to/file#{ext}") if path.to_s.strip.empty?
    file = File.expand_path(path)
    ui.user_error!("#{file} doesn't exist") unless File.file?(file)
    ui.user_error!("#{file} is not a #{ext} file") unless File.extname(file) == ext
    ui.user_error!("Pass sha256:<64 hex characters> (from the artifact's SHA256SUMS)") unless expected_sha.to_s.match?(/\A\h{64}\z/)
    actual = sha256(file)
    ui.user_error!("Checksum mismatch for #{file}:\n  expected #{expected_sha}\n  actual   #{actual}") unless actual.casecmp?(expected_sha.to_s)
    ui.success("Checksum verified: #{actual}")
    file
  end

  # Copies a fresh build into the artifacts folder (never overwriting) and
  # records its checksum and provenance next to it.
  def store_artifact!(source, folder, name, info)
    FileUtils.mkdir_p(folder)
    target = File.join(folder, name)
    ui.user_error!("#{target} already exists; not overwriting a stored artifact") if File.exist?(target)
    FileUtils.cp(source, target)
    sum = sha256(target)
    File.open(File.join(folder, "SHA256SUMS"), "a") { |f| f.puts("#{sum}  #{name}") }
    File.write(File.join(folder, "#{name}.build-info.json"), JSON.pretty_generate(info.merge(sha256: sum)))
    [target, sum]
  end

  # ---------------------------------------------------------------------------
  # Android App Bundle inspection (no bundletool needed)

  def read_varint(bytes, pos)
    result = 0
    shift = 0
    loop do
      byte = bytes.getbyte(pos)
      ui.user_error!("Malformed AndroidManifest.xml in the bundle") if byte.nil?
      pos += 1
      result |= (byte & 0x7f) << shift
      return [result, pos] if byte < 0x80

      shift += 7
    end
  end

  # Top-level protobuf fields as [field number, wire type, value].
  def proto_fields(bytes)
    fields = []
    pos = 0
    while pos < bytes.bytesize
      key, pos = read_varint(bytes, pos)
      field = key >> 3
      wire = key & 7
      case wire
      when 0 then value, pos = read_varint(bytes, pos)
      when 1 then value = bytes.byteslice(pos, 8); pos += 8
      when 2
        len, pos = read_varint(bytes, pos)
        value = bytes.byteslice(pos, len)
        pos += len
      when 5 then value = bytes.byteslice(pos, 4); pos += 4
      else ui.user_error!("Unexpected data in the bundle's AndroidManifest.xml")
      end
      fields << [field, wire, value]
    end
    fields
  end

  def proto_string(fields, number)
    fields.find { |f, w, _| f == number && w == 2 }&.last.to_s.dup.force_encoding("UTF-8")
  end

  # The <manifest> attributes (package, versionCode, versionName) of an AAB's
  # base module, read from its protobuf-encoded manifest.
  def aab_manifest(aab)
    data, status = Open3.capture2("unzip", "-p", aab, "base/manifest/AndroidManifest.xml", binmode: true)
    ui.user_error!("#{aab} has no base/manifest/AndroidManifest.xml; is it an Android App Bundle?") unless status.success? && !data.empty?
    element = proto_fields(data.b).find { |f, w, _| f == 1 && w == 2 }&.last
    ui.user_error!("Couldn't read the manifest element in #{aab}") unless element
    proto_fields(element).select { |f, w, _| f == 4 && w == 2 }.to_h do |_, _, attr|
      fields = proto_fields(attr)
      [proto_string(fields, 2), proto_string(fields, 3)]
    end
  end

  def normalize_fingerprint(text)
    text.to_s.upcase.delete("^0-9A-F")
  end

  # Checks the bundle's package, versionCode, versionName, JAR signature and
  # signing certificate. Returns the manifest values.
  def verify_aab!(aab, package:, version:, version_code:, cert_sha256:)
    manifest = aab_manifest(aab)
    checks = { "package" => package, "versionCode" => version_code.to_s, "versionName" => version }
    checks.each do |key, expected|
      actual = manifest[key]
      ui.user_error!("#{File.basename(aab)}: #{key} is #{actual.inspect}, expected #{expected.inspect}") unless actual == expected
    end

    # Not -strict: upload keys are self-signed and untimestamped, which strict
    # mode reports as errors. Every entry must still be signed and intact.
    verify, verify_status = Open3.capture2e("jarsigner", "-verify", aab)
    unless verify_status.success? && verify.include?("jar verified.") && !verify.match?(/unsigned entries|not signed/i)
      ui.user_error!("#{File.basename(aab)}: jarsigner could not verify the bundle's signature")
    end

    cert, = Open3.capture2e("keytool", "-printcert", "-jarfile", aab)
    signer = normalize_fingerprint(cert[/SHA256:\s*([0-9A-F:]+)/, 1])
    ui.user_error!("#{File.basename(aab)} is not signed with the Ultimate Devotional upload key") unless signer == normalize_fingerprint(cert_sha256)

    ui.success("Bundle verified: #{package} #{version} (versionCode #{version_code}), signed with the upload key")
    manifest
  end

  # ---------------------------------------------------------------------------
  # Google Play (read-only)

  # Everything Play reports about versionCodes, read inside a temporary edit
  # that is always deleted, never committed. Returns nil after explaining what
  # to do when the service account has no access to the app.
  def play_snapshot(package)
    json_key = require_secret_file!("PLAY_JSON_KEY_PATH")
    require "supply"
    config = FastlaneCore::Configuration.create(Supply::Options.available_options,
                                                json_key: json_key, package_name: package)
    client = Supply::Client.make_from_config(params: config)
    client.begin_edit(package_name: package)
    begin
      tracks = client.tracks.map do |t|
        { track: t.track,
          releases: Array(t.releases).map do |r|
            { name: r.name, status: r.status, fraction: r.user_fraction,
              codes: Array(r.version_codes).map(&:to_i) }
          end }
      end
      bundles = client.aab_version_codes.map(&:to_i).sort
      apks = client.apks_version_codes.map(&:to_i).sort
    ensure
      client.abort_current_edit
    end
    codes = tracks.flat_map { |t| t[:releases].flat_map { |r| r[:codes] } } + bundles + apks
    { package: package, tracks: tracks, bundles: bundles, apks: apks, max: codes.max }
  rescue FastlaneCore::Interface::FastlaneError => e
    raise unless e.message.include?("does not have permission")

    explain_play_permission(package)
    nil
  end

  def explain_play_permission(package)
    ui.error("The Google Play service account can sign in but has no access to #{package}.")
    ui.message(<<~TEXT)
      To grant it (an account owner or admin does this in Play Console):
        1. Play Console → Users and permissions → find the service account used by the
           Remnant Study Bible lanes → Manage → App permissions → Add app → The Ultimate Devotional.
        2. For status only: "View app information and download bulk reports (read-only)".
           For the internal lane also: "Release apps to testing tracks".
           For the production lane also: "Release to production, exclude devices, and use Play App Signing".
        3. Apply, then run `fastlane android status` again (changes can take a few minutes).
      No new key is needed; the same service-account key is reused.
    TEXT
  end

  def print_play_snapshot(info, local_code: nil)
    rows = info[:tracks].flat_map do |t|
      if t[:releases].empty?
        [[t[:track], "-", "-", "-"]]
      else
        t[:releases].map do |r|
          status = r[:fraction] ? "#{r[:status]} (#{(r[:fraction] * 100).round(1)}%)" : r[:status]
          [t[:track], r[:name].to_s, status, r[:codes].join(", ")]
        end
      end
    end
    puts Terminal::Table.new(title: "Google Play: #{info[:package]}", headings: %w[Track Release Status versionCodes], rows: rows)
    ui.message("App bundles Play lists: #{info[:bundles].length} (highest #{info[:bundles].max || '-'}); APKs: #{info[:apks].length} (highest #{info[:apks].max || '-'})")
    ui.success("Highest versionCode Play reports: #{info[:max] || '-'}; next unused: #{(info[:max] || 0) + 1}")
    return unless local_code

    seen = info[:tracks].any? { |t| t[:releases].any? { |r| r[:codes].include?(local_code) } } ||
           info[:bundles].include?(local_code) || info[:apks].include?(local_code)
    if seen
      ui.error("versionCode #{local_code} (in build.gradle) is already on Google Play")
    else
      ui.success("versionCode #{local_code} (in build.gradle) is not in any track or in Play's bundle list")
    end
    ui.message("Note: Play's API lists bundles kept by the app, not every upload attempt. An upload rejected " \
               "before processing, or one in an edit that was never committed, is not listed; Play Console " \
               "(Test and release → App bundle explorer) is the final word.")
  end

  # ---------------------------------------------------------------------------
  # App Store Connect (read-only)

  CLOSED_VERSION_STATES = %w[ACCEPTED PENDING_DEVELOPER_RELEASE PENDING_APPLE_RELEASE PROCESSING_FOR_APP_STORE
                             READY_FOR_SALE READY_FOR_DISTRIBUTION REPLACED_WITH_NEW_VERSION
                             DEVELOPER_REMOVED_FROM_SALE REMOVED_FROM_SALE].freeze

  def asc_app(bundle_id, api_key)
    Spaceship::ConnectAPI.token = Spaceship::ConnectAPI::Token.from(hash: api_key)
    app = Spaceship::ConnectAPI::App.find(bundle_id)
    ui.user_error!("App Store Connect has no app with bundle ID #{bundle_id} visible to this key") unless app
    app
  end

  # Every build of `version` (all pages), newest first.
  def asc_builds(app, version)
    Spaceship::ConnectAPI::Build.all(app_id: app.id, version: version, sort: "-uploadedDate", limit: 200)
                                .select { |b| b.app_version == version }
  end

  def asc_snapshot(bundle_id, version, api_key)
    app = asc_app(bundle_id, api_key)
    live = app.get_live_app_store_version
    versions = app.get_app_store_versions.map do |v|
      { version: v.version_string, state: v.app_store_state,
        version_state: (v.app_version_state if v.respond_to?(:app_version_state)) }
    end
    builds = asc_builds(app, version)
    { app: app, live: live&.version_string, versions: versions, builds: builds,
      next_build: (builds.map { |b| b.version.to_i }.max || 0) + 1 }
  end

  def print_asc_snapshot(info, version, local_build: nil)
    app = info[:app]
    ui.success("App Store Connect: #{app.name} (#{app.bundle_id}), live version #{info[:live] || '-'}")
    rows = info[:versions].first(5).map { |v| [v[:version], v[:state], v[:version_state]] }
    puts Terminal::Table.new(title: "App Store versions", headings: %w[Version State Distribution], rows: rows)
    rows = info[:builds].first(10).map { |b| [b.app_version, b.version, b.processing_state, b.uploaded_date, b.expired ? "yes" : "no"] }
    if rows.empty?
      ui.message("No TestFlight builds for #{version}")
    else
      puts Terminal::Table.new(title: "TestFlight builds for #{version}", headings: %w[Version Build State Uploaded Expired], rows: rows)
    end
    record = info[:versions].find { |v| v[:version] == version }
    ui.message("App Store version #{version}: #{record ? record[:state] : 'not created yet'}")
    ui.success("Next available build number for #{version}: #{info[:next_build]}")
    return unless local_build

    if local_build < info[:next_build]
      ui.error("The project's build number #{local_build} is already used for #{version}; use #{info[:next_build]} or higher")
    else
      ui.success("The project's build number #{local_build} is available")
    end
  end

  # Stops unless `version` is higher than the live App Store version and not a
  # version Apple has closed to new builds.
  def ensure_ios_version_open!(info, version)
    record = info[:versions].find { |v| v[:version] == version }
    if record
      closed = [record[:state], record[:version_state]].compact & CLOSED_VERSION_STATES
      ui.user_error!("App Store version #{version} is #{closed.first} and takes no new builds") unless closed.empty?
    end
    live = info[:live]
    ui.user_error!("Couldn't read the live App Store version") unless live
    ui.user_error!("Version #{version} must be higher than the live #{live}") unless Gem::Version.new(version) > Gem::Version.new(live)
  end

  # ---------------------------------------------------------------------------
  # iOS archive inspection

  def plist_json(path)
    out, status = Open3.capture2("plutil", "-convert", "json", "-o", "-", path)
    ui.user_error!("Couldn't read #{File.basename(path)}") unless status.success?
    JSON.parse(out)
  end

  # Checks an IPA's bundle ID, version, build, App Store signing (Apple
  # Distribution certificate of the team, App Store profile, no debugging
  # entitlement) and code-signature integrity.
  def verify_ipa!(ipa, bundle_id:, version:, build:, team_id:, profile_name:)
    Dir.mktmpdir("ud-ipa") do |dir|
      _, status = Open3.capture2e("unzip", "-q", ipa, "Payload/*", "-d", dir)
      ui.user_error!("Couldn't unpack #{File.basename(ipa)}") unless status.success?
      app = Dir[File.join(dir, "Payload", "*.app")].first
      ui.user_error!("#{File.basename(ipa)} has no Payload/*.app") unless app

      info = plist_json(File.join(app, "Info.plist"))
      { "CFBundleIdentifier" => bundle_id, "CFBundleShortVersionString" => version,
        "CFBundleVersion" => build.to_s }.each do |key, expected|
        ui.user_error!("#{File.basename(ipa)}: #{key} is #{info[key].inspect}, expected #{expected.inspect}") unless info[key] == expected
      end

      _, status = Open3.capture2e("codesign", "--verify", "--deep", "--strict", app)
      ui.user_error!("#{File.basename(ipa)}: the code signature does not verify") unless status.success?
      details, = Open3.capture2e("codesign", "-dvv", app)
      authority = details[/^Authority=(.+)$/, 1].to_s
      team = details[/^TeamIdentifier=(.+)$/, 1].to_s
      unless authority.start_with?("Apple Distribution:") && team == team_id
        ui.user_error!("#{File.basename(ipa)} is signed by #{authority.inspect} (team #{team}), not an Apple Distribution certificate of #{team_id}")
      end

      profile_plist = File.join(dir, "profile.plist")
      _, status = Open3.capture2e("security", "cms", "-D", "-i", File.join(app, "embedded.mobileprovision"), "-o", profile_plist)
      ui.user_error!("#{File.basename(ipa)} has no readable provisioning profile") unless status.success?
      profile = plist_json(profile_plist)
      ui.user_error!("#{File.basename(ipa)} uses profile #{profile['Name'].inspect}, expected #{profile_name.inspect}") unless profile["Name"] == profile_name
      ui.user_error!("#{File.basename(ipa)} uses a development or ad hoc profile") if profile.key?("ProvisionedDevices")

      ents_out, = Open3.capture2("codesign", "-d", "--entitlements", ":-", app)
      ents_file = File.join(dir, "entitlements.plist")
      File.write(ents_file, ents_out)
      ents = plist_json(ents_file)
      ui.user_error!("#{File.basename(ipa)} allows debugging (get-task-allow); not an App Store build") if ents["get-task-allow"]
      ui.user_error!("#{File.basename(ipa)}: push entitlement is #{ents['aps-environment'].inspect}, expected production") unless ents["aps-environment"].nil? || ents["aps-environment"] == "production"
    end
    ui.success("IPA verified: #{bundle_id} #{version} (#{build}), App Store signed for team #{team_id}")
  end
end
