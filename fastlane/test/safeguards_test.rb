# Offline tests of the iOS release lanes' safeguards. Nothing here can reach
# App Store Connect: network sockets are blocked, store and build actions
# (build_app, upload_to_testflight, deliver, app_store_connect_api_key) are
# replaced by recorders, the App Store Connect snapshot is a fixture, and no
# real credential is loaded.
#
#   RBENV_VERSION=3.4.11 BUNDLE_GEMFILE=fastlane/Gemfile bundle exec ruby fastlane/test/safeguards_test.rb

require "socket"
require "tmpdir"
require "fileutils"
require "digest"

module NoNetwork
  def new(*args) = raise("network disabled in safeguard tests (#{args.first})")
  def open(*args) = raise("network disabled in safeguard tests (#{args.first})")
end
TCPSocket.singleton_class.prepend(NoNetwork)
Socket.singleton_class.prepend(Module.new { def tcp(*args, **) = raise("network disabled in safeguard tests (#{args.first})") })

TMP = Dir.mktmpdir("ud-fastlane-test")
at_exit { FileUtils.rm_rf(TMP) }
def secret(name)
  path = File.join(TMP, name)
  File.write(path, "test")
  File.chmod(0o600, path)
  path
end
ENV["UD_FASTLANE_ENV"] = File.join(TMP, "missing.env")
ENV["ASC_KEY_ID"] = "TESTKEY"
ENV["ASC_ISSUER_ID"] = "test-issuer"
ENV["ASC_KEY_PATH"] = secret("AuthKey_TEST.p8")
ENV["UD_ARTIFACTS_DIR"] = File.join(TMP, "artifacts")
ENV["FASTLANE_SKIP_UPDATE_CHECK"] = "1"
ENV["FASTLANE_OPT_OUT_USAGE"] = "1"

require "fastlane"
Fastlane.load_actions

CALLS = []
STUBS = %w[build_app upload_to_testflight deliver app_store_connect_api_key].freeze
module RecordActions
  def trigger_action_by_name(method_sym, custom_dir, from_action, *arguments)
    name = method_sym.to_s
    return super unless STUBS.include?(name)

    params = arguments.first || {}
    # deliver must get an empty metadata folder: record what it contained.
    params = params.merge(metadata_entries: Dir.children(params[:metadata_path])) if name == "deliver" && params[:metadata_path]
    CALLS << [name, params]
    name == "app_store_connect_api_key" ? { key_id: "TESTKEY" } : nil
  end
end
Fastlane::Runner.prepend(RecordActions)
Spaceship::ConnectAPI::Token.define_singleton_method(:from) { |**| raise "App Store Connect disabled in tests" }

ff = Fastlane::FastFile.new(File.expand_path("../Fastfile", __dir__))

Build = Struct.new(:app_version, :version, :processing_state, :uploaded_date, :expired)
def asc(live: "1.2.0", versions: [], builds: [])
  { app: nil, live: live,
    versions: versions.map { |v, s| { version: v, state: s, version_state: nil } },
    builds: builds.map { |n, state, expired| Build.new("1.2.1", n.to_s, state, "2026-12-24", expired) },
    next_build: (builds.map(&:first).max || 0) + 1 }
end
$asc = asc
UD.define_singleton_method(:asc_snapshot) { |*_| $asc }
UD.define_singleton_method(:print_asc_snapshot) { |*_args, **_kw| nil }
$verified = []
REAL_VERIFY_IPA = UD.method(:verify_ipa!)
UD.define_singleton_method(:verify_ipa!) { |ipa, **kw| $verified << [ipa, kw] }

$results = []
def check(name)
  CALLS.clear
  $verified.clear
  yield
  $results << [:pass, name]
rescue StandardError => e
  $results << [:fail, name, "#{e.class}: #{e.message.lines.first}"]
end
def expect_refused(lane, params, message, ff)
  ff.runner.execute(lane, :ios, params)
  raise "lane did not refuse"
rescue FastlaneCore::Interface::FastlaneError => e
  raise "refused for another reason: #{e.message.lines.first.strip}" unless e.message.include?(message)
  ran = CALLS.map(&:first) & %w[build_app upload_to_testflight deliver]
  raise "a store/build action ran before refusing: #{ran}" unless ran.empty?
end
def calls(name) = CALLS.select { |n, _| n == name }.map(&:last)

IPA = File.join(TMP, "UltimateDevotional-1.2.1-1.ipa")
File.write(IPA, "not a real ipa")
SHA = Digest::SHA256.file(IPA).hexdigest
BETA = { ipa: IPA, sha256: SHA, version: "1.2.1", build: 1 }.freeze
NOTES = File.join(TMP, "whats-new.txt")
File.write(NOTES, "Fixes and improvements.")
SUBMIT = { version: "1.2.1", build: 1, release_notes: NOTES, uses_encryption: "false", idfa: "false",
           third_party_content: "false", confirm: "submit 1.2.1 (1) for review" }.freeze

# --- build ------------------------------------------------------------------------
check("build: refused off the release branch, before building") do
  expect_refused(:build, { version: "1.2.1", build: 1 }, "Release builds run only on", ff)
end
check("build: project version mismatch is refused") do
  saved = %i[ensure_branch! ensure_clean_tree! ensure_pushed!].to_h { |m| [m, UD.method(m)] }
  UD.define_singleton_method(:ensure_branch!) { |_| "fix/ios-1.2.1-hotfix" }
  UD.define_singleton_method(:ensure_clean_tree!) { nil }
  UD.define_singleton_method(:ensure_pushed!) { "0123456789abcdef0123456789abcdef01234567" }
  begin
    expect_refused(:build, { version: "1.2.1", build: 2 }, "The Xcode project is", ff)
    $asc = asc(builds: [[1, "VALID", false]])
    expect_refused(:build, { version: "1.2.1", build: 1 }, "already used for 1.2.1", ff)
    $asc = asc(live: "1.2.1")
    expect_refused(:build, { version: "1.2.1", build: 1 }, "must be higher than the live", ff)
  ensure
    saved.each { |m, impl| UD.define_singleton_method(m, impl) }
  end
end

# --- beta ---------------------------------------------------------------------------
check("beta: wrong checksum is refused before verification or upload") do
  expect_refused(:beta, BETA.merge(sha256: "0" * 64), "Checksum mismatch", ff)
  raise "IPA was inspected" unless $verified.empty?
end
check("beta: missing IPA is refused") do
  expect_refused(:beta, BETA.merge(ipa: File.join(TMP, "none.ipa")), "doesn't exist", ff)
end
check("beta: a file that is not an IPA fails real verification") do
  UD.define_singleton_method(:verify_ipa!, REAL_VERIFY_IPA)
  begin
    expect_refused(:beta, BETA, "Couldn't unpack", ff)
  ensure
    UD.define_singleton_method(:verify_ipa!) { |ipa, **kw| $verified << [ipa, kw] }
  end
end
check("beta: build number already on App Store Connect is refused") do
  $asc = asc(builds: [[1, "VALID", false]])
  expect_refused(:beta, BETA, "already used", ff)
end
check("beta: closed App Store version is refused") do
  $asc = asc(versions: [["1.2.1", "READY_FOR_SALE"]])
  expect_refused(:beta, BETA, "takes no new builds", ff)
end
check("beta: dry run uploads nothing") do
  $asc = asc
  ff.runner.execute(:beta, :ios, BETA.merge(dry_run: true))
  raise "upload ran" unless calls("upload_to_testflight").empty?
  raise "IPA identity not checked" unless $verified.first&.last == { bundle_id: "com.rsb.ultimatedevotional", version: "1.2.1", build: 1, team_id: "H3B2T87NY7", profile_name: "iOS Team Store Provisioning Profile: com.rsb.ultimatedevotional" }
end
check("beta: uploads that IPA to TestFlight only, no review submission") do
  $asc = asc
  ff.runner.execute(:beta, :ios, BETA)
  p = calls("upload_to_testflight").first or raise "no upload"
  { ipa: IPA, skip_submission: true, distribute_external: false, app_identifier: "com.rsb.ultimatedevotional" }.each do |k, v|
    raise "#{k} is #{p[k].inspect}, expected #{v.inspect}" unless p[k] == v
  end
  raise "deliver ran" unless calls("deliver").empty?
end

# --- submit -----------------------------------------------------------------------------
check("submit: no confirmation is refused") do
  expect_refused(:submit, SUBMIT.merge(confirm: nil), "confirm:\"submit 1.2.1 (1) for review\"", ff)
end
check("submit: confirmation for another build is refused") do
  expect_refused(:submit, SUBMIT.merge(confirm: "submit 1.2.1 (2) for review"), "pass exactly", ff)
end
%i[uses_encryption idfa third_party_content].each do |key|
  check("submit: missing #{key} answer is refused") do
    expect_refused(:submit, SUBMIT.merge(key => nil), "Pass #{key}:true or #{key}:false", ff)
  end
end
check("submit: missing release notes are refused") do
  expect_refused(:submit, SUBMIT.merge(release_notes: nil), "release_notes", ff)
end
check("submit: build not on App Store Connect is refused") do
  $asc = asc
  expect_refused(:submit, SUBMIT, "is not on App Store Connect", ff)
end
check("submit: build still processing is refused") do
  $asc = asc(builds: [[1, "PROCESSING", false]])
  expect_refused(:submit, SUBMIT, "not VALID yet", ff)
end
check("submit: expired build is refused") do
  $asc = asc(builds: [[1, "VALID", true]])
  expect_refused(:submit, SUBMIT, "has expired", ff)
end
check("submit: dry run submits nothing") do
  $asc = asc(builds: [[1, "VALID", false]])
  ff.runner.execute(:submit, :ios, SUBMIT.merge(dry_run: true))
  raise "deliver ran" unless calls("deliver").empty?
end
check("submit: sends only release notes, no binary, screenshots or other metadata; manual release") do
  $asc = asc(builds: [[1, "VALID", false]])
  ff.runner.execute(:submit, :ios, SUBMIT)
  p = calls("deliver").first or raise "no submission"
  { app_version: "1.2.1", build_number: "1", skip_binary_upload: true, skip_screenshots: true,
    submit_for_review: true, automatic_release: false, phased_release: false, reject_if_possible: false,
    run_precheck_before_submit: false, overwrite_screenshots: false,
    release_notes: { "en-US" => "Fixes and improvements." }, metadata_entries: [],
    submission_information: { export_compliance_uses_encryption: false, add_id_info_uses_idfa: false,
                              content_rights_contains_third_party_content: false } }.each do |k, v|
    raise "#{k} is #{p[k].inspect}, expected #{v.inspect}" unless p[k] == v
  end
  raise "upload ran" unless calls("upload_to_testflight").empty?
end

$results.each { |r| puts "#{r[0] == :pass ? 'PASS' : 'FAIL'}  #{r[1]}#{r[2] ? "  (#{r[2]})" : ''}" }
puts "#{$results.count { |r| r[0] == :pass }}/#{$results.length} passed"
exit($results.all? { |r| r[0] == :pass } ? 0 : 1)
