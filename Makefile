# Corepack runs the yarn that package.json's `packageManager` pins, whatever yarn is on the PATH.
YARN := corepack yarn

# Instrumenta's targets, which join `verify` and `precommit`. A copy without the standards, such as a
# mirror, has neither file and goes without them. A checkout that has not fetched them, such as a
# deploy's, can do everything but those two.
ifneq ($(wildcard .toolchain-config),)
ifneq ($(filter verify precommit, $(MAKECMDGOALS)),)
include socius-artifacts/instrumenta/instrumenta.mk
else
-include socius-artifacts/instrumenta/instrumenta.mk
endif
endif

.DEFAULT_GOAL := help

.PHONY: help
help: ## List the targets
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | sort | awk 'BEGIN { FS = ":.*## " } { printf "  %-18s %s\n", $$1, $$2 }'

.PHONY: install
install: ## Install dependencies as the lockfile pins them and arm the git hooks (`make install frozen=false` to update it)
ifeq ($(frozen), false)
	$(YARN) install
else
	$(YARN) install --immutable
endif
	$(YARN) husky

.PHONY: upgrade
upgrade: ## Open the interactive dependency upgrade interface
	$(YARN) upgrade-interactive

.PHONY: commit
commit: ## Commit through the guided prompt
	$(YARN) commit

.PHONY: format
format: ## Rewrite formatting with Prettier
	$(YARN) format

.PHONY: format-check
format-check: ## Report formatting without changing anything
	$(YARN) format:check

.PHONY: lint
lint: ## Lint with ESLint, tolerating no warnings
	$(YARN) lint

.PHONY: lint-fix
lint-fix: ## Lint and autofix what ESLint can
	$(YARN) lint:fix

.PHONY: typecheck
typecheck: ## Typecheck without emitting
	$(YARN) typecheck

.PHONY: test
test: ## Run the unit tests once
	$(YARN) test

.PHONY: test-coverage
test-coverage: ## Run the unit tests with coverage thresholds enforced
	$(YARN) test:coverage

.PHONY: build
build: ## Build the extension into dist/
	$(YARN) build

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
	$(YARN) tsx scripts/publish.ts $(ARTIFACTS_DIRECTORY)/*.zip

.PHONY: lint-actions
lint-actions: ## Check the workflow YAML before CI does
	actionlint

.PHONY: precommit
precommit: format-check lint ## The quick subset, for the pre-commit hook

.PHONY: verify
verify: format-check lint typecheck test-coverage build lint-actions ## Everything CI gates on

.PHONY: clean
clean: ## Remove node_modules
	rm -rfd ./node_modules
