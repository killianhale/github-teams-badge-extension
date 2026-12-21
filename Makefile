# The package manager is the one package.json pins in `packageManager`, run through Corepack, and npm
# where it pins none. RUN runs one of the package's scripts, and EXEC a command one of its packages has.
PACKAGE_MANAGER := $(if $(shell grep -s '"packageManager": *"yarn@' package.json),yarn,npm)
RUN := $(if $(filter yarn,$(PACKAGE_MANAGER)),corepack yarn,npm run)
EXEC := $(if $(filter yarn,$(PACKAGE_MANAGER)),corepack yarn,npx --no --)
INSTALL := $(if $(filter yarn,$(PACKAGE_MANAGER)),corepack yarn install$(if $(filter false,$(frozen)),, --immutable),npm $(if $(filter false,$(frozen)),install,ci))

# Whether package.json declares a script of that name, for a target that runs one only where it is.
has-script = $(shell grep -s '"$(1)":' package.json)

# Instrumenta validates the repository against its standards, and joins `verify` and `precommit`
# wherever a `.instrumentarc.json` says the standards apply and Instrumenta is installed; a copy
# without them, such as a mirror, goes without it. A commit can be made where not every tool is, as a
# release commits its version bump on a runner, so `precommit` asks about the files alone.
.PHONY: check-standards
check-standards: ## Validate the repository against its standards (`fix=true` writes what "exposes" implies)
	npx --no instrumenta validate --only setup --only schemas$(if $(filter true,$(fix)), --fix)$(if $(or $(filter false,$(tools)),$(filter precommit,$(MAKECMDGOALS))), --no-tools)

ifneq ($(and $(wildcard .instrumentarc.json),$(wildcard node_modules/.bin/instrumenta)),)
precommit: check-standards
verify: check-standards
endif

.DEFAULT_GOAL := help

.PHONY: help
help: ## List the targets
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | sort | awk 'BEGIN { FS = ":.*## " } { printf "  %-18s %s\n", $$1, $$2 }'

.PHONY: install
install: ## Install dependencies as the lockfile pins them and arm any git hooks (`make install frozen=false` to update it)
	$(if $(wildcard package.json),$(INSTALL))
	$(if $(wildcard .husky),$(EXEC) husky)

.PHONY: upgrade
upgrade: ## Upgrade dependencies: interactively under Yarn, within their ranges under npm
	$(if $(filter yarn,$(PACKAGE_MANAGER)),corepack yarn upgrade-interactive,npm update)

.PHONY: commit
commit: ## Commit through the guided prompt
	$(RUN) commit

.PHONY: format
format: ## Rewrite formatting with Prettier
	$(RUN) format

.PHONY: format-check
format-check: ## Report formatting without changing anything
	$(RUN) format:check

.PHONY: lint
lint: ## Lint with ESLint, tolerating no warnings
	$(RUN) lint

.PHONY: lint-fix
lint-fix: ## Lint and autofix what ESLint can
	$(RUN) lint:fix

.PHONY: typecheck
typecheck: ## Typecheck without emitting
	$(RUN) typecheck

.PHONY: test
test: ## Run the unit tests once
	$(RUN) test

.PHONY: test-coverage
test-coverage: ## Run the unit tests with coverage thresholds enforced
	$(RUN) test:coverage

.PHONY: build
build: ## Build the extension into dist/
	$(RUN) build

# The manifest holds the version, since it is the one Chrome reads.
VERSION = $(shell node -p "JSON.parse(fs.readFileSync('public/manifest.json', 'utf-8')).version")
ARTIFACTS_DIRECTORY = artifacts
ARTIFACT = $(ARTIFACTS_DIRECTORY)/github-teams-badge-extension-$(VERSION).zip

.PHONY: artifacts
artifacts: build ## Build the extension and pack it into the zip a release carries and the store takes
	rm -rf $(ARTIFACTS_DIRECTORY)
	mkdir -p $(ARTIFACTS_DIRECTORY)
	cd dist && zip -qr ../$(ARTIFACT) . -x 'icons/icon.svg'
	@echo "Packed $(ARTIFACT)"

# A version that has not shipped ships as written: one set by hand, or still in draft, is left alone.
.PHONY: version
version: ## Raise the manifest's patch version where the current one is published (`commit=true` to commit and push; `GH_TOKEN` set, or a `gh` login)
	@set -e; \
	state=$$(gh release view v$(VERSION) --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2> /dev/null || echo none); \
	if [ "$$state" != published ]; then \
		echo "v$(VERSION) has not been published, so it is the version to release."; \
		exit 0; \
	fi; \
	$(EXEC) tsx scripts/bump-version.ts; \
	raised=$$(node -p "JSON.parse(fs.readFileSync('public/manifest.json', 'utf-8')).version"); \
	echo "Raised the version from $(VERSION) to $$raised."; \
	if [ "$(commit)" = true ]; then \
		git add public/manifest.json; \
		git commit -m "chore(tooling): raise the version to $$raised"; \
		git push origin HEAD:main; \
	fi

# Asked of GitHub rather than of the local tags, which only say what was last fetched. A draft
# still open for this version takes the new artifact, so the one reviewed is the latest verified.
.PHONY: release
release: ## Draft a GitHub release carrying the artifact, unless this version is published (`GH_TOKEN` set, or a `gh` login)
	@set -e; \
	test -f $(ARTIFACT) || { echo 'No artifact. Run `make artifacts` first.'; exit 1; }; \
	state=$$(gh release view v$(VERSION) --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2> /dev/null || echo none); \
	case $$state in \
		published) \
			echo "v$(VERSION) is already published; raise the version in public/manifest.json to release again." ;; \
		draft) \
			gh release upload v$(VERSION) $(ARTIFACT) --clobber; \
			gh release edit v$(VERSION) --draft --target "$$(git rev-parse HEAD)" ;; \
		*) \
			gh release create v$(VERSION) $(ARTIFACT) --draft --title v$(VERSION) --generate-notes --target "$$(git rev-parse HEAD)" ;; \
	esac

.PHONY: artifacts-restore
artifacts-restore: ## Download a release's artifact, so what is published is what was reviewed (`tag=<tag>`)
	@set -e; \
	test -n "$(tag)" || { echo 'Pass the release tag: make artifacts-restore tag=<tag>'; exit 1; }; \
	mkdir -p $(ARTIFACTS_DIRECTORY); \
	gh release download "$(tag)" --dir $(ARTIFACTS_DIRECTORY) --pattern '*.zip' --clobber

.PHONY: publish
publish: ## Submit the restored artifact to the Chrome Web Store (`CHROME_WEB_STORE_*` set)
	$(EXEC) tsx scripts/publish.ts $(ARTIFACTS_DIRECTORY)/*.zip

.PHONY: lint-actions
lint-actions: ## Check the workflow YAML before CI does
	actionlint

.PHONY: precommit
precommit: format-check lint ## The quick subset, for the pre-commit hook

.PHONY: verify
verify: format-check lint typecheck test-coverage $(if $(wildcard .github/workflows),lint-actions) build ## Everything CI gates on

.PHONY: clean
clean: ## Remove node_modules
	rm -rfd ./node_modules
