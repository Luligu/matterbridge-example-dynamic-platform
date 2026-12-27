# <img src="https://matterbridge.io/assets/matterbridge.svg" alt="Matterbridge Logo" width="64px" height="64px">&nbsp;&nbsp;&nbsp;Matterbridge dynamic platform example plugin changelog

[![npm version](https://img.shields.io/npm/v/matterbridge-example-dynamic-platform.svg)](https://www.npmjs.com/package/matterbridge-example-dynamic-platform)
[![npm downloads](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/Luligu/b21088ab9c9f2b119b42c33f0fef218d/raw/npm-matterbridge-example-dynamic-platform.json)](https://www.npmjs.com/package/matterbridge-example-dynamic-platform)
[![Docker Version](https://img.shields.io/docker/v/luligu/matterbridge/latest?label=docker%20version)](https://hub.docker.com/r/luligu/matterbridge)
[![Docker Pulls](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/Luligu/b21088ab9c9f2b119b42c33f0fef218d/raw/docker.json)](https://hub.docker.com/r/luligu/matterbridge)
![Node.js CI](https://github.com/Luligu/matterbridge-example-dynamic-platform/actions/workflows/build.yml/badge.svg)
![CodeQL](https://github.com/Luligu/matterbridge-example-dynamic-platform/actions/workflows/codeql.yml/badge.svg)
[![codecov](https://codecov.io/gh/Luligu/matterbridge-example-dynamic-platform/branch/main/graph/badge.svg)](https://codecov.io/gh/Luligu/matterbridge-example-dynamic-platform)
[![tested with Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18.svg?logo=vitest&logoColor=white)](https://vitest.dev)
[![styled with Oxc](https://img.shields.io/badge/styled_with-Oxc-9BE4E0.svg?logo=oxc&logoColor=white)](https://oxc.rs/docs/guide/usage/formatter.html)
[![linted with Oxc](https://img.shields.io/badge/linted_with-Oxc-9BE4E0.svg?logo=oxc&logoColor=white)](https://oxc.rs/docs/guide/usage/linter.html)
[![TypeScript Native](https://img.shields.io/badge/TypeScript_Native-3178C6?logo=typescript&logoColor=white)](https://github.com/microsoft/typescript-go)
[![ESM](https://img.shields.io/badge/ESM-Node.js-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![matterbridge.io](https://img.shields.io/badge/matterbridge.io-online-brightgreen)](https://matterbridge.io)

[![powered by](https://img.shields.io/badge/powered%20by-matterbridge-blue)](https://www.npmjs.com/package/matterbridge)
[![powered by](https://img.shields.io/badge/powered%20by-matter--history-blue)](https://www.npmjs.com/package/matter-history)
[![powered by](https://img.shields.io/badge/powered%20by-node--ansi--logger-blue)](https://www.npmjs.com/package/node-ansi-logger)
[![powered by](https://img.shields.io/badge/powered%20by-node--persist--manager-blue)](https://www.npmjs.com/package/node-persist-manager)

---

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

If you like this project and find it useful, please consider giving it a star on [GitHub](https://github.com/Luligu/matterbridge-example-dynamic-platform) and sponsoring it.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="120"></a>

---

## [3.1.3] - Dev branch

### Changed

- [platform]: Force the V2X mode of the `Evse V2X` device at each start. `CurrentMode` is persistent, so a mode selected by a controller was restored after a restart.
- [platform]: Simulate the `Evse V2X` device when `useInterval` is enabled: the vehicle discharges into the home from 80% to 20%, then recharges, by 1% each minute. State, state of charge, current, power and imported/exported energy are updated. The simulation follows `SupplyState` and discharges only in the V2X mode. The initial `SupplyState` is now `Enabled` (charging and discharging). Current and power follow `MaximumChargeCurrent` and `MaximumDischargeCurrent`, up to 16 A, and are updated as soon as a command changes them.
- [platform]: Simulate the session of the `Evse V2X` device when `useInterval` is enabled: a new session starts at each start, with the `SessionID`, `SessionDuration`, `SessionEnergyCharged` and `SessionEnergyDischarged` attributes and the `EVConnected`, `EnergyTransferStarted` and `EnergyTransferStopped` events.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.1.2] - 2026-12-27

### Added

- [platform]: Add a second, bidirectional `Evse V2X` device. It enables the `SoCReporting` feature (`StateOfCharge` 80%, `BatteryCapacity` 60 kWh, Matter 1.6.1 § 9.3.8.17-18) and the `V2X` feature, is discharging 3.68 kW into the home in the V2X mode, and sets `esaCanGenerate` with an `absMinPower` of -11 kW on its `DeviceEnergyManagement` endpoint. It is added after the other devices, so their endpoint numbers don't change. The original `Evse` is unchanged.
- [platform]: `ScheduleLock` now sets the `expiringUserTimeout` parameter of `createUserPinDoorLockClusterServer()`, creating the `ExpiringUserTimeout` attribute (Matter 1.6.1 § 5.2.9.36) and enabling `DoorLock.UserType.ExpiringUser` temporary PIN users (Matter 1.6.1 § 5.2.6.18.8). The expiry itself is enforced by the matter.js `DoorLockServer` (matter.js 0.18.0 and later).

### Changed

- [package]: Bump `@types/node` to v.26.6.12.
- [package]: Bump `oxfmt` to v.0.84.0.
- [package]: Bump `oxlint` to v.1.99.0.
- [agents]: Update `.agents/README.md` to v.1.0.9.
- [agents]: Update `.agents/rules/chip-tests.instructions.md`, `.claude/rules/chip-tests/chip-tests.instructions.md` and `.github/instructions/chip-tests/chip-tests.instructions.md` to v.1.0.2.
- [vscode]: Update `.vscode/settings.json` to v.1.0.23.
- [agents]: Update `AGENTS.md` to v.1.0.16.
- [config]: Update `SHARED-AGENTS.md` to v.1.0.3.
- [scripts]: Update `scripts/downloads.mjs` to v.2.3.0.
- [scripts]: Update `scripts/run-chip-test.mjs` to v.1.6.0.
- [agents]: Add `.agents/skills/chip-tool/SKILL.md`, `.claude/skills/chip-tool/SKILL.md` and `.github/skills/chip-tool/SKILL.md` v.1.0.0.
- [agents]: Add `.agents/skills/chip-tool/scripts/preflight.mjs`.
- [workflows]: Add `.github/workflows/badges.yml`.
- [scripts]: Update `scripts/badges.mjs` to v.1.0.2.
- [codex]: Update `.codex/config.toml` to v.1.0.10.
- [styleguide]: Update `STYLEGUIDE.md` to v.1.2.0.
- [package]: Bump `oxlint-tsgolint` to v.7.1.2000.
- [package]: Bump `typescript` to v.7.1.2.
- [agents]: Update `.agents/rules/testing.instructions.md`, `.claude/rules/testing/testing.instructions.md` and `.github/instructions/testing/testing.instructions.md` to v.1.0.9.
- [agents]: Update `.claude/settings.json` to v.1.0.13.
- [config]: Update `.github/agents/matterbridge-no-delegate.agent.md` to v.1.0.1.
- [config]: Update `.github/agents/matterbridge-orchestrator.agent.md` to v.1.0.2.
- [agents]: Remove `.github/copilot-instructions.md`.
- [vscode]: Update `.vscode/extensions.json` to v.1.0.6.
- [agents]: Remove `CLAUDE.md`.
- [agents]: Remove `GEMINI.md`.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.1.1] - 2026-11-28

### Added

- [WaterHeater]: Add a 200 L tank and simulated estimated heat required, reporting zero at or above the target temperature.
- [Energy]: Add 50 Hz frequency values to the WaterHeater, Evse, SolarPower, BatteryStorage and HeatPump examples.
- [WaterHeater]: Simulate heat demand based on mode, water temperature and boost state, with a second heating element during boost.
- [HeatPump]: Add regression tests for thermostat TagList support, semantic tags, User Label servers and example room labels.

### Changed

- [chip-test]: Skip the provisional Temperature Alarm cluster on the oven and refrigerator cabinets when `MATTERBRIDGE_CHIP_TEST=1`.
- [chip-test]: Apply the `TC_DeviceBasicComposition.py` patch and allow provisional elements in `TC_DeviceConformance.py`.
- [package]: Upgrade package.
- [package]: Bump `@types/node` to v.26.6.11.
- [package]: Bump `oxfmt` to v.0.80.0.
- [package]: Bump `oxlint` to v.1.95.0.
- [package]: Bump `oxlint-tsgolint` to v.7.0.2009.
- [agents]: Update `.agents/rules/plugin-frontend.instructions.md`, `.claude/rules/plugin-frontend/plugin-frontend.instructions.md` and `.github/instructions/plugin-frontend/plugin-frontend.instructions.md` to v.1.0.3.
- [codex]: Update `.codex/config.toml` to v.1.0.8.
- [agents]: Update `.github/commit-message-instructions.md` to v.1.0.1.
- [vscode]: Update `.vscode/settings.json` to v.1.0.21.
- [vscode]: Update `.vscode/tasks.json`.
- [agents]: Update `AGENTS.md` to v.1.0.12.
- [config]: Update `CODE_OF_CONDUCT.md` to v.1.0.0.
- [config]: Update `CONTRIBUTING.md` to v.1.0.1.
- [scripts]: Update `scripts/downloads.mjs`.
- [scripts]: Update `scripts/git-sync-dev.mjs`.
- [scripts]: Update `scripts/prepublish-clean.mjs`.
- [config]: Update `src/module.ts`.
- [config]: Update `vitest/module.test.ts`.
- [config]: Update `SHARED-AGENTS.md` to v.1.0.0.
- [config]: Add `TOOLCHAIN.md` v.1.0.1.
- [agents]: Update `.antigravity/settings.json` to v.1.0.6.
- [agents]: Update `.claude/settings.json` to v.1.0.12.
- [codex]: Update `.codex/rules/default.rules` to v.1.0.8.
- [package]: Bump `@vitest/coverage-v8` to v.5.1.2.
- [package]: Bump `vitest` to v.5.1.2.
- [workflows]: Update `.github/workflows/build.yml` to v.2.0.8.
- [workflows]: Update `.github/workflows/codecov.yml` to v.2.0.8.
- [workflows]: Update `.github/workflows/codeql.yml` to v.2.0.0.
- [workflows]: Update `.github/workflows/publish.yml` to v.2.0.7.
- [config]: Update `.gitignore` to v.1.0.5.
- [config]: Update `.oxfmtrc.json` to v.1.2.0.
- [config]: Update `.oxlintrc.json` to v.1.2.1.
- [config]: Update `vitest.config.ts` to v.2.0.9.
- [package]: Bump `node-ansi-logger` to v.3.3.3.
- [package]: Bump `node-persist-manager` to v.2.1.3.
- [agents]: Update `.agents/README.md` to v.1.0.6.
- [agents]: Update `.agents/rules/chip-tests.instructions.md`, `.claude/rules/chip-tests/chip-tests.instructions.md` and `.github/instructions/chip-tests/chip-tests.instructions.md` to v.1.0.1.
- [agents]: Update `.agents/rules/matterbridge.instructions.md`, `.claude/rules/matterbridge/matterbridge.instructions.md` and `.github/instructions/matterbridge/matterbridge.instructions.md` to v.1.0.4.
- [agents]: Update `.agents/rules/testing.instructions.md`, `.claude/rules/testing/testing.instructions.md` and `.github/instructions/testing/testing.instructions.md` to v.1.0.8.
- [agents]: Update `.agents/skills/verify-agent-context/SKILL.md`, `.claude/skills/verify-agent-context/SKILL.md` and `.github/skills/verify-agent-context/SKILL.md` to v.1.0.6.
- [workflows]: Update `.github/workflows/chip-tests.yml` to v.1.0.1.
- [vscode]: Update `.vscode/extensions.json` to v.1.0.6.
- [styleguide]: Update `STYLEGUIDE.md` to v.1.1.1.
- [scripts]: Remove `scripts/run-chip-tests.mjs`.
- [scripts]: Update `scripts/run-chip-test.mjs`.
- [config]: Remove `.github/agents/matterbridge.agent.md`.
- [config]: Add `.github/agents/matterbridge-no-delegate.agent.md` v.1.0.0.
- [config]: Add `.github/agents/matterbridge-orchestrator.agent.md` v.1.0.1.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.1.0] - 2026-10-23

### Breaking changes

- [matterbridge]: Require matterbridge v.3.11.0 with matter v.1.6.1.
- [node]: Drop Node.js 20 support, matching matterbridge v.3.11.0. Supported versions are Node.js 22.13, 24 and 26.

### Added

- [devcontainer]: Add [`Dev Container`](.devcontainer/README.md) v.2.2.0 with dual Node and Bun runtime support.
- [agents]: Add a [`shared setup`](.agents/README.md) for all agents: OpenAI Codex, Claude Code, GitHub Copilot and Google Gemini / Antigravity.
- [platform]: Add `RfidLock` device: a door lock with the User, PinCredential, and RfidCredential (RID) features, testing the `numberOfRfidUsersSupported` parameter of `createUserPinDoorLockClusterServer()` (Matter 1.6.0 § 5.2.4). `SetCredential`, `GetCredentialStatus`, and `ClearCredential` already handle `DoorLock.CredentialType.Rfid` generically in `MatterbridgeDoorLockServer`, so no RFID-specific command handlers were needed for this device.
- [Oven]/[Refrigerator]: Add a `TemperatureAlarm` example to the demo cabinets.
- [Momentary switch]: Report `productId` `0x8000` on the composed `Momentary switch` bridged device, so Home Assistant's `(vendorId, productId)` allowlist can match the `ha_entitylabel` FixedLabels on `switch4`/`switch5`/`switch6` (requires matterbridge's `createDefaultBridgedDeviceBasicInformationClusterServer()` optional `productId` parameter).
- [agents]: Add [`commit message instructions`](.github/commit-message-instructions.md) v.1.0.0 for the VS Code Copilot "Generate Commit Message" button (Conventional Commits).
- [agents]: Add the Copilot `Matterbridge` custom agent (`.github/agents/matterbridge.agent.md`) that works without subagents.

### Fixed

- [Oven]: Add the required Bake mode to the lower cabinet so Oven Mode initializes successfully.

### Changed

- [tsconfig]: Remove `**/__test__/*` from the `tsconfig.build.json` and `tsconfig.build.production.json` exclusions.
- [workflows]: Update `build.yml` and `codecov.yml` to v.2.0.8 and `publish.yml` to v.2.0.7.
- [package]: Remove `--disable-nested-config` from the `lint` and `lint:fix` scripts.
- [package]: Run `checkDependencies` and `updateDependencies` with `npx npm-check-updates@latest`.
- [package]: Update the `package.json` description to "Matterbridge example dynamic plugin".
- [styleguide]: Update [`STYLEGUIDE.md`](STYLEGUIDE.md) to v.1.1.0: align it with the lint and format config and add the Commit Messages and Changelog sections.
- [scripts]: Update `scripts` to v.2.0.0.
- [scripts]: Update `scripts/deep-clean.mjs` and `scripts/prepublish-clean.mjs` to v.2.1.0: also remove `tmp/` and `bun.lock`.
- [vscode]: Update `.vscode/settings.json` to v.1.0.16: configure commit message instructions, exclude templates from Vitest discovery and refine terminal command approvals.
- [vscode]: Add Bundle, Minify, Obfuscate, Pack and Docker install tasks to `.vscode/tasks.json`.
- [gitignore]: Update `.gitignore` to v.1.0.5: ignore `tmp/`, `.DS_Store` and Windows `Zone.Identifier` files.
- [lint]: Update `.oxlintrc.json` and `.oxfmtrc.json` to v.1.2.0: align shared ignore patterns.
- [vitest]: Replace `vite.config.ts` with `vitest.config.ts` v.2.0.9 and update test and coverage exclusions.
- [agents]: Update `.claude/settings.json` to v.1.0.9, `.antigravity/settings.json` to v.1.0.6 and `.codex/rules/default.rules` to v.1.0.7.
- [package]: Remove the `softReset:bun` script.
- [package]: Upgrade package.
- [package]: Bump `oxfmt` to v.0.74.0.
- [package]: Bump `oxlint` to v.1.89.0.
- [package]: Bump `oxlint-tsgolint` to v.7.0.2004.
- [package]: Bump `vitest` to v.5.0.5.
- [package]: Bump `@vitest/coverage-v8` to v.5.0.5.
- [package]: Bump `@types/node` to v.26.6.5.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.0.3] - 2026-08-30

### Breaking changes

- [matterbridge]: Require matterbridge v.3.10.7 with matter v.1.6.0.
- [fanControl]: Matterbridge v.3.10.7 now manages the compliant FanControl `fanMode` and `percentSetting` synchronization; plugins now only update `percentCurrent` as physical device feedback from `fanMode` and `percentSetting`.

### Added

- [platform]: Add `ScheduleLock` device: a door lock with the User, PinCredential, and optional WeekDayAccessSchedules, YearDayAccessSchedules, and HolidaySchedules features.
- [platform]: Add `closureSlidingGate` device with pedestrian opening support. Thanks Ludovic BOUÉ.
- [platform]: Add `closureRoofWindow` device with ventilation opening support. Thanks Ludovic BOUÉ.
- [devcontainer]: Upgrade the `Dev Container` to v.2.0.0, using the Node.js and Bun stack.

### Changed

- [package]: Update dependencies.
- [package]: Bump `@types/node` to v.26.4.0.
- [package]: Bump `oxfmt` to v.0.65.0.
- [package]: Bump `oxlint` to v.1.80.0.
- [package]: Bump `node-ansi-logger` to v.3.3.1.
- [package]: Bump `node-persist-manager` to v.2.1.1.

### Fixed

- [speaker]: Update to the `Speaker` constructor options object required by matterbridge v.3.10.6.
- [fanControl]: `percentSetting` is no longer nullable in matterbridge v.3.10.6; set it to 0 instead of null when turning off the air conditioner.
- [energy]: Update `WaterHeater`, `Evse`, `SolarPower`, `BatteryStorage`, and `HeatPump` to the options object constructor, present since matterbridge v.3.10.7. The deprecated positional-arguments constructors are still supported but no longer used in this plugin.
- [devices]: Update `RoboticVacuumCleaner`, `Oven.addCabinet`, `Cooktop.addSurface`, and `Refrigerator.addCabinet` to the options object form, removing the last `typescript/no-deprecated` oxlint suppressions in the platform.
- [platform]: Make the local `addDevice` helper generic (`addDevice<T extends MatterbridgeEndpoint>`) so it returns the same subclass it was given, removing 9 `typescript/no-unsafe-type-assertion` oxlint suppressions at its call sites.
- [platform]: Type `initializePlugin`'s `config` parameter directly as `DynamicPlatformConfig`, matching the pattern used in production plugins, removing the last `typescript/no-unsafe-type-assertion` cast on plugin startup.
- [illuminance]: `luxToMatter`/`matterToLux` were missing the `+ 1` offset required by the Matter spec's `MeasuredValue = 10,000 x log10(illuminance) + 1` formula (Matter 1.6.0 § 2.2.5.1); every encoded illuminance value was off by 1. Fixed and aligned with the corrected implementation in matterbridge's `packages/utils`.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.0.2] - 2026-08-14

### Breaking changes

- [matterbridge]: Require matterbridge v.3.10.5 with matter v.1.6.0.

### Added

- [chip]: Add chip-test toolchain agents instruction and chip-test runner.
- [chip]: Add `chipTests.json`/`chipTests.md` with the generic device basic composition, conformance and default warnings tests (all tests pass ✅). Document known CHIP test suite bugs.
- [chip]: Add `chipTests.json`/`chipTests.md` with the ClosureControl and ClosureDimension cluster tests (all tests pass ✅).
- [frontend]: Add plugin-frontend agents instructions.
- [platform]: Add `closureGarageDoor` device. Thanks Ludovic BOUÉ.
- [platform]: Add `closureVenetianBlind` device with Lift and Tilt panels. Thanks Ludovic BOUÉ.
- [platform]: Add a thermostat auto mode with schedules (Weekdays and Weekend schedules) including 2 sub endpoints with temperature and humidity sensors, using `createDefaultSchedulesThermostatClusterServer()`. Thanks Ludovic BOUÉ.
- [thermostat]: Add a thermostat auto mode with thermostat suggestions (Comfort and Eco presets with a pre-seeded suggestion) including 2 sub endpoints with temperature and humidity sensors, using `createDefaultThermostatSuggestionsClusterServer()`. Thanks Ludovic BOUÉ.
- [devcontainer]: Bump `devcontainer` to v.1.2.0.

### Changed

- [package]: Upgrade package.
- [package]: Update dependencies.
- [package]: Bump `typescript` to v.7.0.2.
- [package]: Bump `@types/node` to v.26.2.0.
- [package]: Bump `oxfmt` to v.0.63.0.
- [package]: Bump `oxlint` to v.1.78.0.
- [package]: Bump `oxlint-tsgolint` to v.7.0.2001.
- [package]: Update agents configs.

### Fixed

- [platform]: Fix AirConditioner. Thanks Ludovic BOUÉ.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.0.1] - 2026-07-17

### Changed

- [package]: Apply uniform style.
- [package]: Upgrade package.
- [package]: Update dependencies.
- [package]: Bump `@types/node` to v.26.1.0.
- [package]: Bump `@typescript/native-preview` to v.7.0.0-dev.20260707.2.
- [package]: Bump `@vitest/coverage-v8` to v.4.1.10.
- [package]: Bump `node-ansi-logger` to v.3.3.0.
- [package]: Bump `node-persist-manager` to v.2.1.0.
- [package]: Bump `oxfmt` to v.0.58.0.
- [package]: Bump `oxlint` to v.1.73.0.
- [package]: Bump `oxlint-tsgolint` to v.0.24.0.
- [package]: Bump `vitest` to v.4.1.10.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [3.0.0] - 2026-06-19

### Breaking changes

- [matterbridge]: Require matterbridge v.3.9.0 with matter v.1.5.1 and matter.js v.0.17.1.

### Added

- [fan]: Set FanControl.fanMode on remote FanControl.percentSetting changes. Thanks Ludovic BOUÉ (https://github.com/Luligu/matterbridge-example-dynamic-platform/issues/55).
- [codex]: Add `AGENTS.md` for Codex.
- [codex]: Add `.codex\config.toml` configuration for Codex.
- [codex]: Add `.codex\rules\default.rules` rules (sandbox) for Codex.

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.12 and the [new toolchain](README.md#repository-setup).
- [workflow]: Bump `.github\workflows\build.yml` config to v.2.0.5.
- [workflow]: Bump `.github\workflows\codecov.yml` config to v.2.0.6.
- [workflow]: Bump `.github\workflows\publish.yml` config to v.2.0.5.
- [oxlint]: Bump `oxlint` config to v.1.0.13.
- [oxfmt]: Bump `oxfmt` config to v.1.0.3.
- [devcontainer]: Bump `.devcontainer/devcontainer.json` config to v.1.0.4.
- [package]: Bump `.vscode/extensions.json` config to v.1.0.4.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.18] - 2026-06-05

### Breaking changes

- [matterbridge]: Require matterbridge v.3.8.0 with matter v.1.5.1 and matter.js v.0.17.1.

### Added

- [codecov]: Add merge of Jest and Vitest coverage reports. This allows to run both Jest and Vitest tests in the same package and have a unified coverage report in Codecov.

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.11.

- [package]: Bump `@eslint/json` to v.2.0.0.
- [package]: Bump `@eslint/markdown` to v.8.0.2.
- [package]: Bump `@types/node` to v.25.9.1.
- [package]: Bump `@vitest/coverage-istanbul` to v.4.1.8.
- [package]: Bump `@vitest/eslint-plugin` to v.1.6.19.
- [package]: Bump `eslint` to v.10.4.1.
- [package]: Bump `eslint-plugin-jsdoc` to v.63.0.1.
- [package]: Bump `eslint-plugin-prettier` to v.5.5.6.
- [package]: Bump `npm-check-updates` to v.22.2.2.
- [package]: Bump `ts-jest` to v.29.4.11.
- [package]: Bump `typescript-eslint` to v.8.60.1.
- [package]: Bump `vitest` to v.4.1.8.

- [oxlint]: Bump `oxlint` config to v.1.0.2.
- [oxfmt]: Bump `oxfmt` config to v.1.0.2.
- [jest]: Bump `jest` config to v.2.0.2.
- [vitest]: Bump `vitest` config to v.2.0.5.
- [eslint]: Bump `eslint` config to v.2.0.5.
- [prettier]: Bump `.prettierignore` config to v.1.0.1.
- [package]: Bump `.devcontainer/devcontainer.json` config to v.1.0.1.
- [package]: Bump `.vscode/settings.json` config to v.1.0.1.
- [package]: Bump `.vscode/extensions.json` config to v.1.0.1.
- [workflow]: Bump `.github\workflows\build.yml` config to v.2.0.4.
- [workflow]: Bump `.github\workflows\codecov.yml` config to v.2.0.4.
- [workflow]: Bump `.github\workflows\publish.yml` config to v.2.0.4.

- [claude]: Move CLAUDE.md in the repo root.
- [claude]: Add .claude/settings.json with permissions configuration.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.17] - 2025-05-11

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.8.
- [package]: Bump `eslint` to v.10.3.0.
- [package]: Bump `typescript-eslint` to v.8.59.2.
- [package]: Add package script `typecheck`.
- [package]: Add Node.js 26 to package `engines` field.
- [workflows]: Add Node.js 26 to `build.yml` Node matrix and remove Node.js 20.
- [jest]: Bump `jest` to v.30.4.2.
- [jest]: Add `jest` v.2.0.1 config.
- [eslint]: Add `eslint` v.2.0.2 config.
- [agent]: Update `agent instructions`.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.16] - 2025-05-01

### Changed

- [package]: Preliminary compatibility update to `matterbridge 3.8.0`, matter 1.5.1 and matter.js 0.17.0.
- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.7.
- [package]: Bump `typescript` to v.6.0.3.
- [package]: Bump `eslint` to v.10.2.1.
- [package]: Bump `typescript-eslint` to v.8.59.1.
- [package]: Add `.vscode\tasks.json`.
- [package]: Add `.vscode\settings.json`.
- [devcontainer]: Add `Claude Code for VS Code extension` to Dev Container.
- [agent]: Add `.github\copilot-instructions.md` for copilot.
- [agent]: Add `.claude\CLAUDE.md` for claude.
- [agent]: Add agent custom instructions (`testing`) for copilot and claude.
- [agent]: Add agent custom instructions (`matterbridge`) for copilot and claude.
- [eslint]: Remove `eslint-plugin-promise` (not actively maintained) and add optional @typescript-eslint promise rules.
- [package]: Remove `overrides` that was necessary for eslint-plugin-promise.
- [eslint]: Add `eslint` v.2.0.0 config.
- [prettier]: Add `prettier` v.2.0.0 config.
- [jest]: Add `jest` v.2.0.0 config.

## [2.0.15] - 2026-04-08

### Added

- [DoorLock]: Add a doorLock device with User and Pin features.
- [Fan]: Implement Auto >>> percentSetting = null rule. Thanks Ludovic BOUÉ (https://github.com/Luligu/matterbridge-example-dynamic-platform/issues/54).

### Changed

- [package]: Bump package to `automator` v.3.1.5.
- [package]: Bump `eslint` to v.10.2.0.
- [package]: Bump `typescript` to v.6.0.2.
- [package]: Bump `typescript-eslint` to v.8.58.1.
- [devcontainer]: Fix pull of new image.
- [devcontainer]: Update VS Code settings.
- [devcontainer]: Leave matterbridge scripts in the cloned repo.
- [scripts]: Update mb-run script.
- [scripts]: Update package watch script.
- [scripts]: Add prune-releases script.
- [package]: Add `CODE_OF_CONDUCT.md`.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.14] - 2026-03-20

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.3.
- [package]: Bump `eslint` to v.10.0.3.
- [package]: Bump `typescript-eslint` to v.8.57.1.
- [devcontainer]: Update `Dev Container` configuration.
- [devcontainer]: Add postStartCommand to the `Dev Container` configuration.
- [package]: Refactor `build.yml` to use matterbridge dev branch for push and main for pull requests.
- [package]: Add `type checking` script for Jest tests.
- [package]: Update actions versions in workflows.
- [package]: Bump `eslint` to v.10.1.0.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.13] - 2026-03-06

### Dev Breaking Changes

- [oven]: Refactor oven class to use TemperatureNumber for TemperatureControlledCabinet device type (matter 1.4.2 conformance).
- [refrigerator]: Refactor refrigerator class to use TemperatureNumber for TemperatureControlledCabinet device type (matter 1.4.2 conformance).

### Added

- [BridgedOutlet]: Add a bridged outlet with four individually named plugs.
- [onOffMountedLegacy]: Add an onOff Mounted Switch legacy device.
- [dimmerMountedLegacy]: Add a dimmer Mounted Switch legacy device.
- [solarPower]: Add four panels to the Solar Power.
- [soilSensor]: Add a Soil Sensor (Matter 1.5.0).
- [IrrigationSystem]: Add a simple Irrigation System (Matter 1.5.0).
- [IrrigationSystem]: Add an Irrigation System with four zones (Matter 1.5.0).

### Changed

- [matterbridge]: Require `matterbridge` v.3.6.0.
- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.1.
- [package]: Add `@eslint/json`.
- [package]: Add `@eslint/markdown`.
- [package]: Add `CONTRIBUTING.md`.
- [package]: Add `STYLEGUIDE.md`.

### Fixed

- [matter]: Fix Climate to be a compound device (matter 1.4.2 conformance).
- [matter]: Fix AirPurifier to be a compound device (matter 1.4.2 conformance).

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.12] - 2026-02-27

### Dev Breaking Changes

- [devContainer]: Add the new [dev container setup](https://matterbridge.io/reflector/MatterbridgeDevContainer.html).
- [devContainer]: Add the new [reflector dev container setup](https://matterbridge.io/reflector/Reflector.html).
- [devContainer]: Add the guide to [pair Matterbridge with Dev Container](https://matterbridge.io/README-DEV.html#how-to-pair-matterbridge-in-dev-containers)

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.1.0.
- [package]: Bump `eslint` to v.10.0.2.
- [package]: Bump `typescript-eslint` to v.8.56.1.
- [package]: Replace `eslint-plugin-import` with `eslint-plugin-simple-import-sort`.

### Fixed

- [matter]: Fix a few matter 1.4.2 conformance issues raised by chip tests.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.11] - 2026-02-18

### Changed

- [package]: Update dependencies.
- [package]: Bump package to `automator` v.3.0.8.
- [package]: Bump `node-persist-manager` to v.2.0.1.
- [package]: Bump `eslint` to v.10.0.0.
- [package]: Bump `typescript-eslint` to v.8.56.0.
- [eslint]: Use minimatch in ignores.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.10] - 2026-02-11

### Added

- [platform]: Change actuatorEnabled to false when operatingMode = DoorLock.OperatingMode.NoRemoteLockUnlock. Thanks Ludovic BOUÉ (https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/48).

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.3.0.7.
- [animations]: Changed interval management to improve tests efficency.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.9] - 2026-02-07

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.3.0.6.
- [package]: Bumped node-ansi-logger to v.3.2.0.
- [vite]: Added cache under .cache/vite.
- [workflow]: Migrated to trusted publishing / OIDC. Since you can authorize only one workflow with OIDC, publish.yml now does both the publishing with tag latest (on release) and with tag dev (on schedule or manual trigger).

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.8] - 2026-02-04

### Changed

- [package]: Updated dependencies.
- [package]: Updated package.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.7] - 2026-01-31

### Added

- [SmartOutlet]: Added a smart outlet with an energy meter and four individually controllable sockets (with tagList 1, 2, 3 and 4).

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.6] - 2026-01-31

### Added

- [BasicVideoPlayer]: Added a BasicVideoPlayer device (supported by SmartThings).

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.5.2.
- [package]: Bumped package to automator v.3.0.3.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.5] - 2026-01-26

### Added

- [thermostat]: Added a thermostat auto mode with presets (Home, Away, Sleep, Wake, Vacation and GoingToSleep modes) including 3 sub endpoints with flowMeasurement, temperature and humidity sensors. Thanks Ludovic BOUÉ (<https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/42> and https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/43).
- [Energy]: Added an outlet (plug) with onOff cluster, energy measurements and power measurements.
- [EnergyApparent]: Added an outlet (plug) with onOff cluster, apparent energy measurements and power measurements.
- [mountedSwitches]: Added onOffOutlet and dimmableOutlet device types to the mounted device types for conformance to Matter 1.4.2.

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.3.0.2.
- [package]: Required matterbridge 3.5.1.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.4] - 2026-01-20

### Added

- [matter]: Conformance to Matter 1.4.2 and matterbridge 3.5.x.

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.3.0.0.
- [package]: Refactored Dev Container to use Matterbridge mDNS reflector.

### Fixed

- [rvc]: Fix rvc ServiceArea.estimatedEndTime to null.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.3] - 2025-12-25

### Added

- [DevContainer]: Refactored Dev Container setup. The Matterbridge instance can now be paired on native Linux hosts or WSL 2 with Docker engine CLI integration. On Docker Desktop on Windows or macOS is not possible cause Docker Desktop runs inside a VM and not directly on the host so mDNS is not supported.
- [DevContainer]: Since is now possible to pair from Dev Container, named volumes have been added to persist storage and plugins across rebuilds.

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.2.1.1.

### Fixed

- [doorLock]: Fix test for doorLock. Thanks Ludovic BOUÉ (<https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/40>).

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.2] - 2025-12-05

### Changed

- [package]: Updated dependencies.
- [package]: Updated to the current Matterbridge signatures.
- [package]: Requires Matterbridge v.3.4.0.
- [package]: Updated tests to use the Matterbridge Jest module.
- [package]: Bumped package to automator v.2.1.0.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.1] - 2025-11-13

### Changed

- [package]: Updated dependencies.
- [package]: Bumped package to automator v.2.0.12.
- [jest]: Updated jestHelpers to v.1.0.12.
- [workflows]: Use shallow clones and --no-fund --no-audit for faster builds.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [2.0.0] - 2025-10-24

### Changed

- [package]: Bumped platform to v. 2.0.0.
- [package]: Updated dependencies.
- [package]: Bumped package to automator version 2.0.9
- [jest]: Updated jestHelpers to v. 1.0.9.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.4.0] - 2025-10-15

### Added

- [jest]: Added jest helper module v. 1.0.6.
- [platform]: Added a thermostat with auto mode and occupancy and outdoorTemperature.
- [platform]: Added animation to Heat pump. Thanks Ludovic BOUÉ (<https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/35>).
- [platform]: Added Toggle thermostatRunningState heat and cool. Thanks Ludovic BOUÉ (<https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/36>).

### Changed

- [package]: Require matterbridge 3.3.0.
- [index]: Updated to new signature PlatformMatterbridge.
- [platform]: Updated to new signature PlatformMatterbridge.
- [package]: Updated dependencies.
- [package]: Bumped package to automator version 2.0.7
- [workflows]: Ignore any .md in build.yaml.
- [workflows]: Ignore any .md in codeql.yaml.
- [workflows]: Ignore any .md in codecov.yaml.
- [template]: Updated bug_report.md.
- [jest]: Updated jestHelpers to v. 1.0.6.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.12] - 2025-09-14

### Added

- [jest]: Added jest helper module v. 1.0.5.
- [rvc]: Added DustBinFull to the Rvc animation (<https://github.com/Luligu/matterbridge-example-dynamic-platform/pull/31>).

### Changed

- [package]: Updated dependencies.
- [package]: Updated to Automator v. 2.0.6.
- [workflows]: Ignore any .md anywhere.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.11] - 2025-09-09

### Changed

- [package]: Updated dependencies.
- [platform]: Removed attributes setting when is managed by the Matterbridge servers. This add support for **Apple Home Adaptive Lighting**. See <https://github.com/Luligu/matterbridge/discussions/390>.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.10] - 2025-09-06

### Added

- [platform]: Added AirConditioner device class from Matterbridge.
- [platform]: Added a Speaker device type.
- [platform]: Added estimatedEndTime to Rvc animation.

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.2.6.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.9] - 2025-08-30

### Added

- [platform]: Added a door contact sensor
- [platform]: Added a motion sensor
- [platform]: Added an illuminance sensor
- [platform]: Added a temperature sensor
- [platform]: Added an humidity sensor
- [platform]: Added a pressure sensor
- [platform]: Added a flow sensor
- [platform]: Added a climate sensor with temperature, humidity and pressure
- [platform]: Added a mode select device
- [platform]: Added animation in 10 phases for refrigerator
- [platform]: Added animation in 10 phases for oven
- [platform]: Added animation in 10 phases for rvc

### Changed

- [package]: Updated dependencies.
- [package]: Updated to Automator v. 2.0.5.
- [devContainer]: Updated devContainer with repository name for the container and shallow clone matterbridge for speed and memory optimization.
- [package]: Required matterbridge 3.2.5.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.8] - 2025-08-20

### Added

- [rvc]: Removed the supportedMaps workaround for the RVC maps. Thanks Ludovic BOUÉ (#25).
- [platform]: Added the new MicrowaveOven() device class from Matterbridge.
- [platform]: Added the new Oven() device class from Matterbridge.
- [platform]: Added the new Cooktop() device class from Matterbridge.
- [platform]: Added the new Refrigerator() device class from Matterbridge.
- [platform]: Added the RefrigeratorTag to the Refrigerator(). Thanks Ludovic BOUÉ (#27).

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.2.3.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.7] - 2025-08-01

### Added

- [airquality]: Added support of Concentration Measurements for Home app.

### Changed

- [package]: Updated dependencies.

### Fixed

- [platform]: Fixed missed softwareVersion and hardwareVersion. Thanks Tamer.
- [platform]: Fixed missed BridgedDeviceBasicInformation cluster for single class devices. Thanks Tamer.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.6] - 2025-07-25

### Added

- [platform]: Added a Fan with Off High.
- [momentary]: Added 3 other child endpoint to the Momentary Switch to show createDefaultMomentarySwitchClusterServer(). It creates a single click only switch. It is supported by the Home app.
- [platform]: Refactor platform code to improve readability.

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.1.7.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.5] - 2025-07-22

### Added

- [platform]: Changed to the new ExtratorHood() and Dishwasher() from Matterbridge.
- [platform]: Added a Fan with On Off Low Med High.
- [platform]: Added a Fan with complete set of features.

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.1.6.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.3] - 2025-07-20

### Added

- [platform]: Add RVC supportedMaps attribute. Thanks Ludovic BOUÉ (#21).

### Changed

- [package]: Updated dependencies.
- [package]: Required matterbridge 3.1.5.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.2] - 2025-07-06

### Added

- [platform]: Add by default Rvc in mode server for Apple Home issue.

### Changed

- [package]: Updated dependencies.
- [package]: Require matterbridge 3.1.2.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.1] - 2025-07-04

### Added

- [platform]: Added solarPower device type (not supported by the Home app).
- [platform]: Added batteryStoraga device type (not supported by the Home app).
- [platform]: Added heatPump device type (not supported by the Home app).

### Changed

- [platform]: Changed imports from matterbridge/devices.
- [package]: Require matterbridge 3.1.1.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.3.0] - 2025-06-25

### Added

- [DevContainer]: Added support for the **Matterbridge Dev Container** with an optimized named volume for `node_modules`.
- [GitHub]: Added GitHub issue templates for bug reports and feature requests.
- [ESLint]: Refactored the flat config.
- [ESLint]: Added the plugins `eslint-plugin-promise`, `eslint-plugin-jsdoc`, and `@vitest/eslint-plugin`.
- [Jest]: Refactored the flat config.
- [Vitest]: Added Vitest for TypeScript project testing. It will replace Jest, which does not work correctly with ESM module mocks.
- [JSDoc]: Added missing JSDoc comments, including `@param` and `@returns` tags.
- [CodeQL]: Added CodeQL badge in the readme.
- [Codecov]: Added Codecov badge in the readme.

### Changed

- [package]: Require matterbridge 3.0.6.
- [package]: Updated package to Automator v. 2.0.1.
- [package]: Updated dependencies.
- [storage]: Bumped `node-storage-manager` to 2.0.0.
- [logger]: Bumped `node-ansi-logger` to 3.1.1.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.2.4] - 2025-06-13

### Added

- [npm]: The dev of matterbridge-example-dynamic-platform is published with tag **dev** on **npm** each day at 00:00 UTC if there is a new commit.

### Changed

- [package]: Require matterbridge 3.0.6.
- [package]: Updated package.
- [package]: Updated dependencies.
- [subscribe]: Prevent attribute setting when context is offline for air purifier and fan.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.2.3] - 2025-05-25

### Added

- [platform]: Added a cover device with both lift and tilt (supported by the Home app).
- [platform]: Added evse (EV charger) device type (not supported by the Home app).

### Changed

- [package]: Require matterbridge 3.0.5.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.2.2] - 2025-05-19

### Added

- [package]: Added waterHeater device type (not supported by Alexa and Apple Home)

### Changed

- [package]: Changed the RVC from local implementation to the new RoboticVacuumCleaner class from matterbridge.
- [package]: Require matterbridge 3.0.3.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.2.1] - 2025-05-15

### Changed

- [package]: Require matterbridge 3.0.1.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.2.0] - 2025-04-30

### Added

- [platform]: Added Robot Vacuum Cleaner device (supported by SmartThings, Alexa, Home Assistant and partially by Apple Home). Read carefully the readme please and also <https://github.com/Luligu/matterbridge/discussions/264>.
- [platform]: Added OnOff Mounted Switch device (supported by SmartThings, Alexa, Home Assistant).
- [platform]: Added Dimmer Mounted Switch device (supported by SmartThings, Alexa, Home Assistant).
- [platform]: Added Laundry Washer device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Laundry Dryer device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Dishwasher device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Refrigerator device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Oven device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Microwave Oven device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Extractor Hood device (supported by SmartThings, Alexa and Home Assistant).
- [platform]: Added Cooktop device (supported by SmartThings, Alexa and Home Assistant).

### Changed

- [package]: Require matterbridge 3.0.0.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.9] - 2025-04-07

### Added

- [platform]: Added select devices for the frontend Devices panel in the home page.
- [config]: Added enableConcentrationMeasurements option to fix the Apple Home issue: Air Quality devices and all SmokeCoAlarm sensors (with or without Smoke and Co) don't show up in the Home app if any of the concentration measurements clusters is present (Carbon Monoxide Concentration Measurements included).
- [platform]: Added smoke only SmokeCoAlarm sensor (supported by Apple Home 18.4).
- [platform]: Added co only SmokeCoAlarm sensor (supported by Apple Home 18.4).

### Changed

- [package]: Require matterbridge 2.2.7.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.8] - 2025-03-05

### Changed

- [package]: Require matterbridge 2.2.0.
- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.7] - 2025-02-11

### Added

- [platform]: Added generic momentary switch device.
- [platform]: Added generic latching switch device.
- [platform]: Added chaining provided by the new MatterbridgeEndpoint api.

### Changed

- [package]: Updated package.
- [package]: Updated dependencies.
- [package]: Require matterbridge 2.1.5.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.6] - 2025-02-02

### Changed

- [package]: Require matterbridge 2.1.0.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.4] - 2024-12-21

### Added

- [platform]: Added call to super.OnConfigure() and super.OnShutDown() to check endpoints numbers.

### Changed

- [package]: Updated dependencies.
- [package]: Updated package.

### Fixed

- [thermostat]: Fixed temperature

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.3] - 2024-12-16

### Added

- [package]: Added thermostat Heat only with two external temperature sensors (tagged like Indoor and Outdoor).
- [package]: Added thermostat Cool only.
- [package]: Added an airPurifier device with temperature and humidity sensor (supported by Apple Home).
- [package]: Added a pumpDevice device.
- [package]: Added a waterValve device.

### Changed

- [package]: Require matterbridge 1.6.7.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.2] - 2024-12-12

### Added

- [package]: Added the Matter 1.3 airConditioner device (not supported by Apple Home).
- [package]: Require matterbridge 1.6.6.
- [package]: Added Jest test with 100% coverage.

### Changed

- [package]: Updated package.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.1.0] - 2024-11-25

### Changed

- [package]: Verified to work with matterbridge edge (matter.js new API).
- [package]: Require matterbridge 1.6.2
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.24] - 2024-11-10

### Changed

- [package]: Update to matterbridge edge.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.23] - 2024-10-28

### Changed

- [package]: Upgrade to matterbridge 1.6.0.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.22] - 2024-10-01

### Changed

- [package]: Upgrade to new workflows.
- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.21] - 2024-09-19

### Fixed

- [Dimmer] Fixed command handler

### Changed

- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.20] - 2024-09-08

### Fixed

- [Switch] Fixed command handler

### Changed

- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.19] - 2024-09-04

### Added

- [plugin] Added:
- a light with onOff
- a light with onOff, levelControl
- an air quality device

### Changed

- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>

## [1.0.18] - 2024-09-03

### Added

- [plugin] Added:
- a light with onOff, levelControl and colorControl (with HS only) clusters
- a light with onOff, levelControl and colorControl (with XY only) clusters
- a light with onOff, levelControl and colorControl (with CT only) clusters
- a fan with FanControl cluster
- a rainSensor device
- a waterFreezeDetector device
- a waterLeakDetector device
- a smokeCoAlarm device

### Changed

- [package]: Updated dependencies.

<a href="https://www.buymeacoffee.com/luligugithub"><img src="https://matterbridge.io/assets/bmc-button.svg" alt="Buy me a coffee" width="80"></a>
