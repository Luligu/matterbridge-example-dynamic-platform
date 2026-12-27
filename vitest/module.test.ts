/**
 * @file vitest/module.test.ts
 * @description This file contains the tests for the ExampleMatterbridgeDynamicPlatform.
 * @author Luca Liguori
 */

const NAME = 'Platform';
const MATTER_PORT = 8000;
const MATTER_CREATE_ONLY = true;

import { featuresFor, invokeSubscribeHandler, type PlatformMatterbridge } from 'matterbridge';
import type { MatterbridgeDoorLockServer } from 'matterbridge/behaviors';
import { MatterbridgeClosureControlServer } from 'matterbridge/devices';
import { LogLevel } from 'matterbridge/logger';
import { CommonAreaNamespaceTag, CommonNumberTag } from 'matterbridge/matter';
import {
  ClosureControl,
  ClosureDimension,
  ColorControl,
  Descriptor,
  DoorLock,
  ElectricalEnergyMeasurement,
  ElectricalPowerMeasurement,
  EnergyEvse,
  EnergyEvseMode,
  FanControl,
  Identify,
  KeypadInput,
  LevelControl,
  ModeSelect,
  OnOff,
  OvenMode,
  Thermostat,
  WaterHeaterManagement,
  WaterHeaterMode,
} from 'matterbridge/matter/clusters';
import {
  addMatterbridge,
  createServerNode,
  createTestEnvironment,
  destroyTestEnvironment,
  flushServerNode,
  getMatterbridge,
  log,
  loggerInfoSpy,
  loggerLogSpy,
  setDebug,
  setupTest,
  startServerNode,
  stopServerNode,
} from 'matterbridge/test-utils/vitest';

import initializePlugin, { type DynamicPlatformConfig, ExampleMatterbridgeDynamicPlatform } from '../src/module.js';

// Setup the test environment
await setupTest(NAME, false);

describe('TestPlatform', () => {
  let matterbridge: PlatformMatterbridge;
  let dynamicPlatform: ExampleMatterbridgeDynamicPlatform;

  const config: DynamicPlatformConfig = {
    name: 'matterbridge-example-dynamic-platform',
    type: 'DynamicPlatform',
    version: '1.0.0',
    whiteList: [],
    blackList: [],
    useInterval: true,
    enableServerRvc: true,
    debug: false,
    unregisterOnShutdown: false,
  };

  beforeAll(async () => {
    // Setup the Matter test environment
    await createTestEnvironment();

    // Create the server node and aggregator
    await createServerNode(MATTER_PORT);

    // Start the server node if not in create-only mode
    if (!MATTER_CREATE_ONLY) await startServerNode();
    // Bridge mode adds bridgedNode to the bridged devices, so devices of the same type under the aggregator need no tagList
    matterbridge = getMatterbridge('bridge');
  });

  beforeEach(() => {
    // Reset the mock calls before each test
    vi.clearAllMocks();
  });

  afterEach(async () => {
    // Clear debug
    await setDebug(false);
  });

  afterAll(async () => {
    // Stop or flush the server node depending on the create-only mode
    if (MATTER_CREATE_ONLY) await flushServerNode();
    else await stopServerNode();

    // Destroy the Matter test environment
    await destroyTestEnvironment(); // Restore all mocks
    vi.restoreAllMocks();
  });

  it('should throw error in load when version is not valid', () => {
    expect(() => initializePlugin({ ...matterbridge, matterbridgeVersion: '1.5.0' }, log, config)).toThrow(
      'This plugin requires Matterbridge version >= "3.11.0". Please update Matterbridge from 1.5.0 to the latest version in the frontend.',
    );
  });

  it('should initialize platform with config name and set the default config', () => {
    dynamicPlatform = new ExampleMatterbridgeDynamicPlatform(matterbridge, log, config);
    addMatterbridge(dynamicPlatform);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Initializing platform ${config.name}...`);
    expect(config.whiteList).toEqual([]);
    expect(config.blackList).toEqual([]);
    expect(config.useInterval).toBe(true);
    expect(config.enableServerRvc).toBe(true);
  });

  it('should call onShutdown with reason and remove the devices', async () => {
    config.unregisterOnShutdown = true;
    await dynamicPlatform.onShutdown('Test reason');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Shutting down platform ${config.name} with reason: Test reason...`);
    expect(dynamicPlatform.getDevices()).toHaveLength(0);
    config.unregisterOnShutdown = false;
  });

  it('should initialize platform with config name', () => {
    dynamicPlatform = new ExampleMatterbridgeDynamicPlatform(matterbridge, log, config);
    addMatterbridge(dynamicPlatform);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Initializing platform ${config.name}...`);
  });

  it('should call onStart without reason and add no devices', async () => {
    config.whiteList = ['No devices'];
    config.blackList = [];
    await dynamicPlatform.onStart();
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Starting platform ${config.name} with reason: no reason provided...`);
    expect(dynamicPlatform.getDevices()).toHaveLength(0);
  });

  it('should call onShutdown with reason and cleanup the interval', async () => {
    await dynamicPlatform.onShutdown('Test reason');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Shutting down platform ${config.name} with reason: Test reason...`);
  });

  it('should reinitialize platform with config name', () => {
    dynamicPlatform = new ExampleMatterbridgeDynamicPlatform(matterbridge, log, config);
    addMatterbridge(dynamicPlatform);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Initializing platform ${config.name}...`);
  });

  it('should call onStart with reason and add all the devices', async () => {
    config.whiteList = [];
    config.blackList = [];

    await dynamicPlatform.onStart('Test reason');
    expect(dynamicPlatform.getDevices()).toHaveLength(79);
    const heatPumpThermostats = [
      {
        endpoint: dynamicPlatform.heatPump?.getChildEndpointById('LivingThermostat'),
        numberTag: CommonNumberTag.One,
        areaTag: CommonAreaNamespaceTag.LivingRoom,
        room: 'Living Room',
      },
      { endpoint: dynamicPlatform.heatPump?.getChildEndpointById('BedroomThermostat'), numberTag: CommonNumberTag.Two, areaTag: CommonAreaNamespaceTag.Bedroom, room: 'Bedroom' },
    ];
    for (const { endpoint, numberTag, areaTag, room } of heatPumpThermostats) {
      expect(endpoint).toBeDefined();
      if (!endpoint) continue;
      // Matter 1.6.1 Device Library §14.5.6.2 requires the TagList feature on thermostat components.
      expect(featuresFor(endpoint, Descriptor).tagList).toBe(true);
      expect(endpoint.getAttribute('Descriptor', 'tagList')).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ namespaceId: numberTag.namespaceId, tag: numberTag.tag }),
          expect.objectContaining({ namespaceId: areaTag.namespaceId, tag: areaTag.tag }),
        ]),
      );
      expect(endpoint.hasClusterServer('UserLabel')).toBe(true);
      expect(endpoint.getAttribute('UserLabel', 'labelList')).toContainEqual({ label: 'room', value: room });
    }
    expect(dynamicPlatform.waterHeater?.getAttribute(WaterHeaterManagement.id, 'tankVolume')).toBe(200);
    expect(dynamicPlatform.waterHeater?.getAttribute(WaterHeaterManagement.id, 'estimatedHeatRequired')).toBe(2_500_000);
    for (const endpoint of [
      dynamicPlatform.waterHeater?.getChildEndpointById('ElectricalSensor'),
      dynamicPlatform.evse?.getChildEndpointById('ElectricalSensor'),
      dynamicPlatform.evseV2x?.getChildEndpointById('ElectricalSensor'),
      dynamicPlatform.solarPower,
      dynamicPlatform.batteryStorage,
      dynamicPlatform.heatPump,
    ]) {
      expect(endpoint?.getAttribute(ElectricalPowerMeasurement.id, 'frequency')).toBe(50_000);
    }
    // The first Evse charges only; the second reports the vehicle state of charge (SoCReporting) and discharges into the home (V2X).
    const evse = dynamicPlatform.evse;
    const evseFeatures = evse ? featuresFor(evse, 'EnergyEvse') : undefined;
    expect(evseFeatures?.soCReporting).toBe(false);
    expect(evseFeatures?.v2X).toBe(false);
    const evseV2x = dynamicPlatform.evseV2x;
    const evseV2xFeatures = evseV2x ? featuresFor(evseV2x, 'EnergyEvse') : undefined;
    expect(evseV2xFeatures?.soCReporting).toBe(true);
    expect(evseV2xFeatures?.v2X).toBe(true);
    expect(evseV2x?.getAttribute('EnergyEvse', 'stateOfCharge')).toBe(80);
    expect(evseV2x?.getAttribute('EnergyEvse', 'batteryCapacity')).toBe(60_000_000);
    expect(evseV2x?.getAttribute('EnergyEvse', 'state')).toBe(EnergyEvse.State.PluggedInDischarging);
    expect(evseV2x?.getAttribute('EnergyEvseMode', 'currentMode')).toBe(4);
    expect(evseV2x?.getChildEndpointById('ElectricalSensor')?.getAttribute(ElectricalPowerMeasurement.id, 'activePower')).toBe(-3_680_000);
    const evseV2xDem = evseV2x?.getChildEndpointById('DeviceEnergyManagement');
    expect(evseV2xDem?.getAttribute('DeviceEnergyManagement', 'esaCanGenerate')).toBe(true);
    expect(evseV2xDem?.getAttribute('DeviceEnergyManagement', 'absMinPower')).toBe(-11_000_000);
    const lowerCabinet = dynamicPlatform.oven?.getChildEndpointById('LowerCabinet');
    expect(lowerCabinet).toBeDefined();
    expect(lowerCabinet?.getAttribute(OvenMode.id, 'supportedModes')).toEqual(
      expect.arrayContaining([expect.objectContaining({ mode: 4, modeTags: expect.arrayContaining([expect.objectContaining({ value: OvenMode.ModeTag.Bake })]) })]),
    );
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Starting platform ${config.name} with reason: Test reason...`);
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.WARN, expect.anything());
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.ERROR, expect.anything());
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.FATAL, expect.anything());
  }, 60000);

  it('should execute the commandHandlers', async () => {
    expect(dynamicPlatform.getDevices()).toHaveLength(79);
    const percentSettingSubscribers = new Set([dynamicPlatform.airPurifier, dynamicPlatform.fanDefault, dynamicPlatform.fanComplete, dynamicPlatform.airConditioner]);
    // Invoke command handlers
    for (const device of dynamicPlatform.getDevices()) {
      expect(device).toBeDefined();

      if (device.hasClusterServer(Identify)) {
        vi.clearAllMocks();
        await device.invokeBehaviorCommand(Identify, 'identify', { identifyTime: 5 });
        await device.invokeBehaviorCommand(Identify, 'triggerEffect', { effectIdentifier: Identify.EffectIdentifier.Blink, effectVariant: Identify.EffectVariant.Default });
      }

      if (device.hasClusterServer(OnOff)) {
        const onOffFeatures = featuresFor(device, OnOff);

        if (!onOffFeatures.offOnly && !onOffFeatures.deadFrontBehavior) {
          await device.invokeBehaviorCommand(OnOff, 'on');
          await device.invokeBehaviorCommand(OnOff, 'toggle');
        }
        if (!onOffFeatures.deadFrontBehavior) {
          await device.invokeBehaviorCommand(OnOff, 'off');
        }
      }

      if (device.hasClusterServer(ModeSelect)) {
        await device.invokeBehaviorCommand(ModeSelect, 'changeToMode', { newMode: 1 });
      }

      if (device.hasClusterServer(LevelControl)) {
        await device.invokeBehaviorCommand(LevelControl, 'moveToLevel', {
          level: 1,
          transitionTime: 0,
          optionsMask: { executeIfOff: false },
          optionsOverride: { executeIfOff: false },
        });
        await device.invokeBehaviorCommand(LevelControl, 'moveToLevelWithOnOff', {
          level: 1,
          transitionTime: 0,
          optionsMask: { executeIfOff: false },
          optionsOverride: { executeIfOff: false },
        });
      }

      if (device.hasClusterServer(ColorControl)) {
        const colorControlFeatures = featuresFor(device, ColorControl);

        if (colorControlFeatures.xy) {
          await device.invokeBehaviorCommand(ColorControl, 'moveToColor', {
            colorX: 50,
            colorY: 100,
            transitionTime: 0,
            optionsMask: { executeIfOff: false },
            optionsOverride: { executeIfOff: false },
          });
        }
        if (colorControlFeatures.hueSaturation) {
          await device.invokeBehaviorCommand(ColorControl, 'moveToHue', {
            hue: 50,
            direction: ColorControl.Direction.Shortest,
            transitionTime: 0,
            optionsMask: { executeIfOff: false },
            optionsOverride: { executeIfOff: false },
          });
          await device.invokeBehaviorCommand(ColorControl, 'moveToSaturation', {
            saturation: 100,
            transitionTime: 0,
            optionsMask: { executeIfOff: false },
            optionsOverride: { executeIfOff: false },
          });
          await device.invokeBehaviorCommand(ColorControl, 'moveToHueAndSaturation', {
            hue: 50,
            saturation: 100,
            transitionTime: 0,
            optionsMask: { executeIfOff: false },
            optionsOverride: { executeIfOff: false },
          });
        }
        if (colorControlFeatures.colorTemperature) {
          await device.invokeBehaviorCommand(ColorControl, 'moveToColorTemperature', {
            colorTemperatureMireds: 300,
            transitionTime: 0,
            optionsMask: { executeIfOff: false },
            optionsOverride: { executeIfOff: false },
          });
        }
      }

      if (device.hasClusterServer('WindowCovering')) {
        const windowCoveringFeatures = featuresFor(device, 'WindowCovering');

        if (windowCoveringFeatures.lift && windowCoveringFeatures.positionAwareLift) {
          await device.invokeBehaviorCommand('windowCovering', 'upOrOpen');
          await device.invokeBehaviorCommand('windowCovering', 'downOrClose');
          await device.invokeBehaviorCommand('windowCovering', 'stopMotion');
          await device.invokeBehaviorCommand('windowCovering', 'goToLiftPercentage', { liftPercent100thsValue: 5000 });
          if (windowCoveringFeatures.tilt && windowCoveringFeatures.positionAwareTilt) {
            await device.invokeBehaviorCommand('windowCovering', 'goToTiltPercentage', { tiltPercent100thsValue: 5000 });
          }
        }
      }

      if (device.hasClusterServer(ClosureControl)) {
        const features = device.featuresOf(MatterbridgeClosureControlServer.id);
        await device.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
          position: ClosureControl.TargetPosition.MoveToFullyClosed,
          ...(features.motionLatching ? { latch: false } : {}),
        });
        await device.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
          position: ClosureControl.TargetPosition.MoveToSignaturePosition,
          ...(features.motionLatching ? { latch: false } : {}),
        });
        if (features.ventilation) {
          await device.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
            position: ClosureControl.TargetPosition.MoveToVentilationPosition,
            ...(features.motionLatching ? { latch: false } : {}),
          });
        }
        if (features.pedestrian) {
          await device.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
            position: ClosureControl.TargetPosition.MoveToPedestrianPosition,
            ...(features.motionLatching ? { latch: false } : {}),
          });
        }
        await device.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
          position: ClosureControl.TargetPosition.MoveToFullyOpen,
          ...(features.motionLatching ? { latch: false } : {}),
        });
        await device.invokeBehaviorCommand('closureControl', 'ClosureControl.stop', {});
        for (const panel of device.getChildEndpoints()) {
          if (panel.hasClusterServer(ClosureDimension)) {
            const panelFeatures = featuresFor(panel, ClosureDimension);
            await panel.invokeBehaviorCommand('closureDimension', 'ClosureDimension.setTarget', {
              position: 5000,
              ...(panelFeatures.motionLatching ? { latch: false } : {}),
            });
            if (panelFeatures.motionLatching) {
              // Step is only allowed while unlatched (Matter spec §5.5.8.2.4); force the state so the handler under test runs.
              const panelCurrentState = panel.getAttribute(ClosureDimension, 'currentState');
              await panel.setAttribute(ClosureDimension, 'currentState', {
                position: panelCurrentState?.position,
                latch: false,
                ...(panelFeatures.speed ? { speed: panelCurrentState?.speed } : {}),
              });
            }
            await panel.invokeBehaviorCommand('closureDimension', 'ClosureDimension.step', { direction: ClosureDimension.StepDirection.Increase, numberOfSteps: 1 });
          }
        }
      }

      if (device.hasClusterServer(DoorLock)) {
        await device.invokeBehaviorCommand(DoorLock, 'lockDoor', {});
        await device.invokeBehaviorCommand(DoorLock, 'unlockDoor', {});
        await device.setAttribute(DoorLock.id, 'operatingMode', DoorLock.OperatingMode.NoRemoteLockUnlock);
        await device.setAttribute(DoorLock.id, 'operatingMode', DoorLock.OperatingMode.Normal);
      }
      if (device.id === 'UserPinLock') {
        await device.invokeBehaviorCommand(DoorLock, 'lockDoor', {});
        await device.invokeBehaviorCommand(DoorLock, 'unlockDoor', {});
        await device.setAttribute(DoorLock, 'operatingMode', DoorLock.OperatingMode.Normal);
        await device.setAttribute(DoorLock, 'wrongCodeEntryLimit', 3);
        await device.setAttribute(DoorLock, 'userCodeTemporaryDisableTime', 30);
      }
      if (device.id === 'ScheduleLock') {
        await device.invokeBehaviorCommand(DoorLock, 'setUser', {
          operationType: DoorLock.DataOperationType.Add,
          userIndex: 1,
          userName: 'Scheduled User',
          userUniqueId: 100,
          userStatus: DoorLock.UserStatus.OccupiedEnabled,
          userType: DoorLock.UserType.ScheduleRestrictedUser,
          credentialRule: DoorLock.CredentialRule.Single,
        });
        await device.invokeBehaviorCommand(DoorLock, 'setUser', {
          operationType: DoorLock.DataOperationType.Add,
          userIndex: 2,
          userName: 'Temporary Guest',
          userUniqueId: 101,
          userStatus: DoorLock.UserStatus.OccupiedEnabled,
          userType: DoorLock.UserType.ExpiringUser,
          credentialRule: DoorLock.CredentialRule.Single,
        });
        const scheduleLockServer = device.behaviors.supported.doorLock as typeof MatterbridgeDoorLockServer;
        const guestUser = await device.act(async (agent) => agent.get(scheduleLockServer).getUser({ userIndex: 2 }));
        // oxlint-disable-next-line vitest/no-conditional-expect
        expect(guestUser).toMatchObject({
          userName: 'Temporary Guest',
          userUniqueId: 101,
          userStatus: DoorLock.UserStatus.OccupiedEnabled,
          userType: DoorLock.UserType.ExpiringUser,
        });
        await device.invokeBehaviorCommand(DoorLock, 'setWeekDaySchedule', {
          weekDayIndex: 1,
          userIndex: 1,
          daysMask: new DoorLock.DaysMask({ monday: true }),
          startHour: 8,
          startMinute: 30,
          endHour: 17,
          endMinute: 30,
        });
        await device.invokeBehaviorCommand(DoorLock, 'getWeekDaySchedule', { weekDayIndex: 1, userIndex: 1 });
        await device.invokeBehaviorCommand(DoorLock, 'clearWeekDaySchedule', { weekDayIndex: 1, userIndex: 1 });
        await device.invokeBehaviorCommand(DoorLock, 'setYearDaySchedule', { yearDayIndex: 1, userIndex: 1, localStartTime: 1_000, localEndTime: 2_000 });
        await device.invokeBehaviorCommand(DoorLock, 'getYearDaySchedule', { yearDayIndex: 1, userIndex: 1 });
        await device.invokeBehaviorCommand(DoorLock, 'clearYearDaySchedule', { yearDayIndex: 1, userIndex: 1 });
        await device.invokeBehaviorCommand(DoorLock, 'setHolidaySchedule', {
          holidayIndex: 1,
          localStartTime: 3_000,
          localEndTime: 4_000,
          operatingMode: DoorLock.OperatingMode.Vacation,
        });
        await device.invokeBehaviorCommand(DoorLock, 'getHolidaySchedule', { holidayIndex: 1 });
        await device.invokeBehaviorCommand(DoorLock, 'clearHolidaySchedule', { holidayIndex: 1 });
        await device.setAttribute(DoorLock, 'expiringUserTimeout', 15);
        await device.setAttribute(DoorLock, 'expiringUserTimeout', 10);
      }
      if (device.id === 'RfidLock') {
        // oxlint-disable-next-line vitest/no-conditional-expect
        expect(device.getAttribute(DoorLock, 'numberOfRfidUsersSupported')).toBe(10);
        // oxlint-disable-next-line vitest/no-conditional-expect
        expect(device.getAttribute(DoorLock, 'minRfidCodeLength')).toBe(8);
        // oxlint-disable-next-line vitest/no-conditional-expect
        expect(device.getAttribute(DoorLock, 'maxRfidCodeLength')).toBe(20);

        // Matter 1.6.0 § 5.2.4: 14-byte ASCII-hex representation of a 7-byte ISO 14443A UID, within the default [8, 20] range.
        const rfidTag = Buffer.from('04A224B21C6E80', 'ascii');

        // SetCredential/GetCredentialStatus/ClearCredential are handled entirely by MatterbridgeDoorLockServer (no
        // plugin command handler is registered for them), so this only exercises the round trip for coverage;
        // asserting the CredentialType.Rfid GetCredentialStatus response itself is matterbridge core's job.
        await device.invokeBehaviorCommand(DoorLock, 'setUser', {
          operationType: DoorLock.DataOperationType.Add,
          userIndex: 1,
          userName: 'RFID User',
          userUniqueId: 100,
          userStatus: DoorLock.UserStatus.OccupiedEnabled,
          userType: DoorLock.UserType.UnrestrictedUser,
          credentialRule: DoorLock.CredentialRule.Single,
        });
        await device.invokeBehaviorCommand(DoorLock, 'setCredential', {
          operationType: DoorLock.DataOperationType.Add,
          credential: { credentialType: DoorLock.CredentialType.Rfid, credentialIndex: 1 },
          credentialData: rfidTag,
          userIndex: 1,
          userStatus: null,
          userType: null,
        });
        await device.invokeBehaviorCommand(DoorLock, 'getCredentialStatus', { credential: { credentialType: DoorLock.CredentialType.Rfid, credentialIndex: 1 } });
        await device.invokeBehaviorCommand(DoorLock, 'clearCredential', { credential: { credentialType: DoorLock.CredentialType.Rfid, credentialIndex: 1 } });
      }

      if (device.hasClusterServer(FanControl)) {
        const fanControlFeatures = featuresFor(device, FanControl);

        if (fanControlFeatures.step) {
          await device.invokeBehaviorCommand('fanControl', 'step', {
            direction: FanControl.StepDirection.Increase,
            wrap: false,
            lowestOff: false,
          });
        }
        const sequence = device.getAttribute(FanControl.id, 'fanModeSequence');
        const supportsMedium = sequence === FanControl.FanModeSequence.OffLowMedHigh || sequence === FanControl.FanModeSequence.OffLowMedHighAuto;
        const supportsLow = supportsMedium || sequence === FanControl.FanModeSequence.OffLowHigh || sequence === FanControl.FanModeSequence.OffLowHighAuto;
        await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Off);
        if (supportsLow) await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Low);
        if (supportsMedium) await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Medium);
        await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.High);
        // oxlint-disable-next-line typescript/no-deprecated
        await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.On);
        if (fanControlFeatures.auto && device.deviceName === 'Fan auto') {
          await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Auto);
        }

        await device.setAttribute(FanControl.id, 'percentSetting', 50);
        await device.setAttribute(FanControl.id, 'percentSetting', 10);

        await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.Off, FanControl.FanMode.Off);
        if (supportsLow) await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.Low, FanControl.FanMode.Low);
        if (supportsMedium) await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.Medium, FanControl.FanMode.Medium);
        await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.High, FanControl.FanMode.High);
        // oxlint-disable-next-line typescript/no-deprecated
        await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.On, FanControl.FanMode.On);
        if (fanControlFeatures.auto) {
          await invokeSubscribeHandler(device, 'fanControl', 'fanMode', FanControl.FanMode.Auto, FanControl.FanMode.Auto);
        }
        await invokeSubscribeHandler(device, 'fanControl', 'percentSetting', 0, 0);
        await invokeSubscribeHandler(device, 'fanControl', 'percentSetting', 30, 30);
        await invokeSubscribeHandler(device, 'fanControl', 'percentSetting', 50, 50);
        await invokeSubscribeHandler(device, 'fanControl', 'percentSetting', 80, 80);
        if (fanControlFeatures.auto) await device.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Auto);
        await invokeSubscribeHandler(device, 'fanControl', 'percentSetting', null, null);
        // oxlint-disable-next-line vitest/no-conditional-expect
        if (fanControlFeatures.auto && percentSettingSubscribers.has(device)) await expect.poll(() => device.getAttribute(FanControl.id, 'percentCurrent')).toBe(50);
        if (fanControlFeatures.rocking) {
          await invokeSubscribeHandler(device, 'fanControl', 'rockSetting', {}, {});
        }
        if (fanControlFeatures.wind) {
          await invokeSubscribeHandler(device, 'fanControl', 'windSetting', {}, {});
        }
        if (fanControlFeatures.airflowDirection) {
          await invokeSubscribeHandler(device, 'fanControl', 'airflowDirection', {}, {});
        }
      }

      if (device.hasClusterServer('Thermostat')) {
        const thermostatFeatures = featuresFor(device, 'Thermostat');

        if (thermostatFeatures.heating && thermostatFeatures.cooling && thermostatFeatures.autoMode) {
          await device.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Both, amount: 100 });
          if (device.deviceName === 'Thermostat (AutoMode)' || device.deviceName === 'Thermostat (AutoOccupancy)') {
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Off);
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Heat);
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Cool);
          }
          if (device.deviceName === 'Thermostat (AutoMode)' || device.deviceName === 'Thermostat (AutoOccupancy)' || device.deviceName === 'Thermostat (Heat)') {
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Off);
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Heat);
            await device.setAttribute(Thermostat.id, 'occupiedHeatingSetpoint', 2800);
            await device.setAttribute(Thermostat.id, 'occupiedHeatingSetpoint', 2700);
          }
          if (device.deviceName === 'Thermostat (AutoMode)' || device.deviceName === 'Thermostat (AutoOccupancy)' || device.deviceName === 'Thermostat (Cool)') {
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Off);
            await device.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Cool);
            await device.setAttribute(Thermostat.id, 'occupiedCoolingSetpoint', 1600);
            await device.setAttribute(Thermostat.id, 'occupiedCoolingSetpoint', 1500);
          }
          if (device.deviceName === 'Thermostat (AutoOccupancy)') {
            await device.setAttribute(Thermostat.id, 'unoccupiedHeatingSetpoint', 2800);
            await device.setAttribute(Thermostat.id, 'unoccupiedHeatingSetpoint', 2700);
            await device.setAttribute(Thermostat.id, 'unoccupiedCoolingSetpoint', 1600);
            await device.setAttribute(Thermostat.id, 'unoccupiedCoolingSetpoint', 1500);
          }
          await invokeSubscribeHandler(device, 'Thermostat', 'systemMode', Thermostat.SystemMode.Off, Thermostat.SystemMode.Off);
          await invokeSubscribeHandler(device, 'Thermostat', 'occupiedHeatingSetpoint', 2800, 2700);
          await invokeSubscribeHandler(device, 'Thermostat', 'occupiedCoolingSetpoint', 1500, 1400);
          await invokeSubscribeHandler(device, 'Thermostat', 'unoccupiedHeatingSetpoint', 2000, 1900);
          await invokeSubscribeHandler(device, 'Thermostat', 'unoccupiedCoolingSetpoint', 2000, 1900);
        }
      }
    }
  }, 60000);

  it('should expose the ScheduleLock expiringUserTimeout attribute', () => {
    const scheduleLock = dynamicPlatform.getDeviceByName('Lock with Schedules');
    expect(scheduleLock).toBeDefined();
    expect(scheduleLock?.getAttribute(DoorLock, 'expiringUserTimeout')).toBe(10);
  });

  it('should set percent current to 50 when percent setting is null', async () => {
    const percentSettingSubscribers = [dynamicPlatform.airPurifier, dynamicPlatform.fanDefault, dynamicPlatform.fanComplete, dynamicPlatform.airConditioner];

    for (const device of percentSettingSubscribers) {
      if (!device) throw new Error('Expected percent setting subscriber to be registered');
      const setAttributeSpy = vi.spyOn(device, 'setAttribute');

      expect(await invokeSubscribeHandler(device, FanControl, 'percentSetting', null, null)).toBe(true);
      await expect.poll(() => setAttributeSpy.mock.calls.some((call) => call[1] === 'percentCurrent' && call[2] === 50)).toBe(true);

      setAttributeSpy.mockRestore();
    }
  });

  it('should constrain the on high fan to off and high settings', async () => {
    const device = dynamicPlatform.fanOnHigh;
    expect(device).toBeDefined();
    if (!device) return;
    const setAttributeSpy = vi.spyOn(device, 'setAttribute');

    expect(await invokeSubscribeHandler(device, FanControl, 'percentSetting', 30, 0)).toBe(true);
    await expect.poll(() => setAttributeSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'percentCurrent', 100, device.log);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'percentSetting', 100, device.log);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'fanMode', FanControl.FanMode.High, device.log);

    setAttributeSpy.mockClear();
    expect(await invokeSubscribeHandler(device, FanControl, 'percentSetting', 0, 100)).toBe(true);
    await expect.poll(() => setAttributeSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'percentCurrent', 0, device.log);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'percentSetting', 0, device.log);
    expect(setAttributeSpy).toHaveBeenCalledWith(FanControl, 'fanMode', FanControl.FanMode.Off, device.log);

    setAttributeSpy.mockClear();
    expect(await invokeSubscribeHandler(device, FanControl, 'percentSetting', null, 0)).toBe(true);
    expect(setAttributeSpy).not.toHaveBeenCalled();
    setAttributeSpy.mockRestore();
  });

  it('should set the garage door current position from each supported target position', async () => {
    const garageDoor = dynamicPlatform.getDeviceByName('Garage Door');
    expect(garageDoor).toBeDefined();
    if (!garageDoor) return;

    const positions = [
      [ClosureControl.TargetPosition.MoveToFullyClosed, ClosureControl.CurrentPosition.FullyClosed],
      [ClosureControl.TargetPosition.MoveToFullyOpen, ClosureControl.CurrentPosition.FullyOpened],
      [ClosureControl.TargetPosition.MoveToSignaturePosition, ClosureControl.CurrentPosition.OpenedAtSignature],
    ] as const;

    // The demo movement completion runs on a real (unref'd) setTimeout; fake timers let us advance past it
    // instantly instead of waiting on wall-clock time.
    vi.useFakeTimers();
    try {
      for (const [targetPosition, currentPosition] of positions) {
        await garageDoor.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', { position: targetPosition, latch: false });
        await vi.advanceTimersByTimeAsync(2100);
        expect(garageDoor.getAttribute(ClosureControl.id, 'overallCurrentState')).toMatchObject({ position: currentPosition });
      }
    } finally {
      vi.useRealTimers();
    }
  }, 10000);

  it('should move the sliding gate to its pedestrian position', async () => {
    const slidingGate = dynamicPlatform.getDeviceByName('Sliding Gate');
    expect(slidingGate).toBeDefined();
    if (!slidingGate) return;

    vi.useFakeTimers();
    try {
      await slidingGate.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
        position: ClosureControl.TargetPosition.MoveToPedestrianPosition,
        latch: false,
      });
      await vi.advanceTimersByTimeAsync(2100);
      expect(slidingGate.getAttribute(ClosureControl, 'overallCurrentState')).toMatchObject({
        position: ClosureControl.CurrentPosition.OpenedForPedestrian,
        latch: false,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('should move the roof window to its ventilation position', async () => {
    const roofWindow = dynamicPlatform.getDeviceByName('Roof Window');
    expect(roofWindow).toBeDefined();
    if (!roofWindow) return;

    vi.useFakeTimers();
    try {
      await roofWindow.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', {
        position: ClosureControl.TargetPosition.MoveToVentilationPosition,
        latch: false,
      });
      await vi.advanceTimersByTimeAsync(2100);
      expect(roofWindow.getAttribute(ClosureControl, 'overallCurrentState')).toMatchObject({
        position: ClosureControl.CurrentPosition.OpenedForVentilation,
        latch: false,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('should resolve the venetian blind panel target percent for every moveTo position', async () => {
    // The generic ClosureControl loop above invokes moveTo, but the parent-to-panel sync runs inside a
    // real (un-awaited) setTimeout, so it never actually fires during that loop. Drive it explicitly here,
    // waiting past both the parent's targetStateTimeout and each panel's own currentStateTimeout, to
    // exercise every branch of closurePanelTargetPercent and syncClosureVenetianBlindFromPanels.
    const venetianBlind = dynamicPlatform.getDeviceByName('Venetian Blind');
    expect(venetianBlind).toBeDefined();
    if (!venetianBlind) return;
    const liftPanel = venetianBlind.getChildEndpointById('Lift');
    expect(liftPanel).toBeDefined();
    if (!liftPanel) return;

    // The parent/panel movement-completion timers are real (unref'd) setTimeout calls; fake timers let us
    // advance past them instantly instead of waiting on wall-clock time.
    vi.useFakeTimers();
    try {
      // Let any moveTo/setTarget cascade left pending by the generic ClosureControl loop above fully settle
      // (parent targetStateTimeout + panel currentStateTimeout, 1000ms each) before driving our own sequence,
      // so a late-firing leftover timer can't race with and corrupt the assertions below.
      await vi.advanceTimersByTimeAsync(2200);

      const moveToAndWait = async (position: ClosureControl.TargetPosition): Promise<void> => {
        await venetianBlind.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', { position });
        // Advance past the parent's targetStateTimeout (1000ms): sets targetState on both Lift and Tilt.
        await vi.advanceTimersByTimeAsync(1100);
        // Advance past each panel's own currentStateTimeout (1000ms): sets currentState and re-runs
        // syncClosureVenetianBlindFromPanels(), which is what actually resolves overallCurrentState.
        await vi.advanceTimersByTimeAsync(1100);
      };

      await moveToAndWait(ClosureControl.TargetPosition.MoveToFullyOpen);
      expect(liftPanel.getAttribute(ClosureDimension.id, 'targetState')).toMatchObject({ position: 0 });
      expect(venetianBlind.getAttribute(ClosureControl.id, 'overallCurrentState')).toMatchObject({ position: ClosureControl.CurrentPosition.FullyOpened });

      await moveToAndWait(ClosureControl.TargetPosition.MoveToFullyClosed);
      expect(liftPanel.getAttribute(ClosureDimension.id, 'targetState')).toMatchObject({ position: 10000 });
      expect(venetianBlind.getAttribute(ClosureControl.id, 'overallCurrentState')).toMatchObject({ position: ClosureControl.CurrentPosition.FullyClosed });

      await moveToAndWait(ClosureControl.TargetPosition.MoveToSignaturePosition);
      expect(liftPanel.getAttribute(ClosureDimension.id, 'targetState')).toMatchObject({ position: 5000 });
      expect(venetianBlind.getAttribute(ClosureControl.id, 'overallCurrentState')).toMatchObject({ position: ClosureControl.CurrentPosition.PartiallyOpened });
    } finally {
      vi.useRealTimers();
    }
  }, 15000);

  it('should stop the venetian blind without completing pending panel movement', async () => {
    const venetianBlind = dynamicPlatform.getDeviceByName('Venetian Blind');
    expect(venetianBlind).toBeDefined();
    if (!venetianBlind) return;
    const liftPanel = venetianBlind.getChildEndpointById('Lift');
    expect(liftPanel).toBeDefined();
    if (!liftPanel) return;

    // The parent/panel movement-completion timers are real (unref'd) setTimeout calls; fake timers let us
    // advance past them instantly instead of waiting on wall-clock time.
    vi.useFakeTimers();
    try {
      await venetianBlind.invokeBehaviorCommand('closureControl', 'ClosureControl.moveTo', { position: ClosureControl.TargetPosition.MoveToFullyClosed });
      await vi.advanceTimersByTimeAsync(1100);
      expect(liftPanel.getAttribute(ClosureDimension.id, 'targetState')).toMatchObject({ position: 10000 });
      expect(liftPanel.getAttribute(ClosureDimension.id, 'currentState')).toMatchObject({ position: 5000 });

      await venetianBlind.invokeBehaviorCommand('closureControl', 'ClosureControl.stop', {});
      await vi.advanceTimersByTimeAsync(1100);

      expect(liftPanel.getAttribute(ClosureDimension.id, 'currentState')).toMatchObject({ position: 5000 });
      expect(venetianBlind.getAttribute(ClosureControl.id, 'overallCurrentState')).toMatchObject({ position: ClosureControl.CurrentPosition.PartiallyOpened });
    } finally {
      vi.useRealTimers();
    }
  }, 5000);

  it('should execute thermostat preset commands and subscriptions', async () => {
    // Find the Thermostat (AutoModePresets) device which has presets
    const thermoAutoPreset = dynamicPlatform.getDeviceByName('Thermostat (AutoModePresets)');
    expect(thermoAutoPreset).toBeDefined();
    if (!thermoAutoPreset) return;
    expect(thermoAutoPreset.hasClusterServer(Thermostat.id)).toBe(true);

    // Test setpointRaiseLower command
    await thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Heat, amount: 100 });
    await thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Cool, amount: 100 });
    await thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Both, amount: 100 });
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setpointRaiseLower called'));

    // Test setActivePresetRequest command with valid preset
    const presetHandle = new Uint8Array([0x00]);
    await thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setActivePresetRequest', { presetHandle });
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setActivePresetRequest called'));

    // Test setActivePresetRequest command with invalid preset
    const invalidPresetHandle = new Uint8Array([0xff]);
    await expect(thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setActivePresetRequest', { presetHandle: invalidPresetHandle })).rejects.toThrow(
      'Requested PresetHandle not found',
    );
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setActivePresetRequest called'));

    // Test subscriptions
    await invokeSubscribeHandler(thermoAutoPreset, 'Thermostat', 'systemMode', Thermostat.SystemMode.Off, Thermostat.SystemMode.Heat);
    await invokeSubscribeHandler(thermoAutoPreset, 'Thermostat', 'occupiedHeatingSetpoint', 2700, 2800);
    await invokeSubscribeHandler(thermoAutoPreset, 'Thermostat', 'occupiedCoolingSetpoint', 1400, 1500);
    await invokeSubscribeHandler(thermoAutoPreset, 'Thermostat', 'activePresetHandle', new Uint8Array([0x00]), new Uint8Array([0x00]));
    await invokeSubscribeHandler(thermoAutoPreset, 'Thermostat', 'presets', [], []);

    // Matter.js applies preset-derived setpoints to the unoccupied attributes when occupancy is false.
    // It preserves activePresetHandle for the initial preset and then clears it again on subsequent preset changes.
    // It doesn't seem to be spec compliant
    const presetSetpointChecks = [
      { handle: 0x00, unoccupiedHeat: 2200, unoccupiedCool: 2300 },
      { handle: 0x01, unoccupiedHeat: 1800, unoccupiedCool: 2600 },
      { handle: 0x02, unoccupiedHeat: 1800, unoccupiedCool: 2100 },
      { handle: 0x03, unoccupiedHeat: 1900, unoccupiedCool: 2400 },
      { handle: 0x04, unoccupiedHeat: 1600, unoccupiedCool: 2700 },
      { handle: 0x05, unoccupiedHeat: 1850, unoccupiedCool: 2200 },
    ];
    await setDebug(false);
    try {
      for (const preset of presetSetpointChecks) {
        await thermoAutoPreset.invokeBehaviorCommand('Thermostat', 'setActivePresetRequest', { presetHandle: new Uint8Array([preset.handle]) });

        const occupiedHeat = thermoAutoPreset.getAttribute(Thermostat.id, 'occupiedHeatingSetpoint') as number | undefined;
        const occupiedCool = thermoAutoPreset.getAttribute(Thermostat.id, 'occupiedCoolingSetpoint') as number | undefined;
        const unoccupiedHeat = thermoAutoPreset.getAttribute(Thermostat.id, 'unoccupiedHeatingSetpoint') as number | undefined;
        const unoccupiedCool = thermoAutoPreset.getAttribute(Thermostat.id, 'unoccupiedCoolingSetpoint') as number | undefined;
        const activePresetHandle = thermoAutoPreset.getAttribute(Thermostat.id, 'activePresetHandle') as Uint8Array | null | undefined;

        expect(occupiedHeat).toBe(1800);
        expect(occupiedCool).toBe(2200);
        expect(unoccupiedHeat).toBe(preset.unoccupiedHeat);
        expect(unoccupiedCool).toBe(preset.unoccupiedCool);
        // oxlint-disable-next-line no-console
        console.log(
          `Matter.js preset ${preset.handle}: activePresetHandle=${JSON.stringify(activePresetHandle ? Array.from(activePresetHandle) : null)} occupiedHeat=${occupiedHeat} occupiedCool=${occupiedCool} unoccupiedHeat=${unoccupiedHeat} unoccupiedCool=${unoccupiedCool}`,
        );
      }
    } finally {
      await setDebug(false);
    }
  }, 60000);

  it('should execute thermostat suggestion commands and subscriptions', async () => {
    // Find the Thermostat (AutoModeSuggestions) device which has thermostat suggestions
    const thermoAutoSuggestions = dynamicPlatform.getDeviceByName('Thermostat (AutoModeSuggestions)');
    expect(thermoAutoSuggestions).toBeDefined();
    if (!thermoAutoSuggestions) return;
    expect(thermoAutoSuggestions.hasClusterServer(Thermostat.id)).toBe(true);
    expect(thermoAutoSuggestions.getAttribute(Thermostat.id, 'thermostatSuggestions')).toHaveLength(1);

    // Test addThermostatSuggestion command with a valid preset
    const addRequest = { presetHandle: new Uint8Array([0x00]), effectiveTime: null, expirationInMinutes: 45 };
    await thermoAutoSuggestions.invokeBehaviorCommand('Thermostat', 'addThermostatSuggestion', addRequest);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command addThermostatSuggestion called'));
    expect(thermoAutoSuggestions.getAttribute(Thermostat.id, 'thermostatSuggestions')).toHaveLength(2);

    // Test addThermostatSuggestion command with an unknown preset
    const invalidAddRequest = { presetHandle: new Uint8Array([0xff]), effectiveTime: null, expirationInMinutes: 45 };
    await expect(thermoAutoSuggestions.invokeBehaviorCommand('Thermostat', 'addThermostatSuggestion', invalidAddRequest)).rejects.toThrow();
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command addThermostatSuggestion called'));

    // Test removeThermostatSuggestion command with a valid uniqueId
    await thermoAutoSuggestions.invokeBehaviorCommand('Thermostat', 'removeThermostatSuggestion', { uniqueId: 0 });
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command removeThermostatSuggestion called'));
    expect(thermoAutoSuggestions.getAttribute(Thermostat.id, 'thermostatSuggestions')).toHaveLength(1);

    // Test removeThermostatSuggestion command with an unknown uniqueId
    await expect(thermoAutoSuggestions.invokeBehaviorCommand('Thermostat', 'removeThermostatSuggestion', { uniqueId: 99 })).rejects.toThrow();
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command removeThermostatSuggestion called'));

    // Test subscriptions
    await invokeSubscribeHandler(thermoAutoSuggestions, 'Thermostat', 'systemMode', Thermostat.SystemMode.Off, Thermostat.SystemMode.Auto);
    await invokeSubscribeHandler(thermoAutoSuggestions, 'Thermostat', 'occupiedHeatingSetpoint', 2700, 2800);
    await invokeSubscribeHandler(thermoAutoSuggestions, 'Thermostat', 'occupiedCoolingSetpoint', 1400, 1500);
    await invokeSubscribeHandler(thermoAutoSuggestions, 'Thermostat', 'thermostatSuggestions', [], []);
    await invokeSubscribeHandler(thermoAutoSuggestions, 'Thermostat', 'currentThermostatSuggestion', null, null);
  }, 60000);

  it('should execute thermostat schedule commands and subscriptions', async () => {
    // Find the Thermostat (AutoModeSchedules) device which has schedules
    const thermoAutoSchedule = dynamicPlatform.getDeviceByName('Thermostat (AutoModeSchedules)');
    expect(thermoAutoSchedule).toBeDefined();
    if (!thermoAutoSchedule) return;
    expect(thermoAutoSchedule.hasClusterServer(Thermostat.id)).toBe(true);

    // Test setpointRaiseLower command
    await thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Heat, amount: 100 });
    await thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Cool, amount: 100 });
    await thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setpointRaiseLower', { mode: Thermostat.SetpointRaiseLowerMode.Both, amount: 100 });
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setpointRaiseLower called'));

    // Test setActiveScheduleRequest command with a valid schedule
    const scheduleHandle = new Uint8Array([0x00]);
    await thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setActiveScheduleRequest', { scheduleHandle });
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setActiveScheduleRequest called'));
    expect(thermoAutoSchedule.getAttribute(Thermostat.id, 'activeScheduleHandle')).toEqual(scheduleHandle);

    // Switch to the other valid schedule
    const otherScheduleHandle = new Uint8Array([0x01]);
    await thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setActiveScheduleRequest', { scheduleHandle: otherScheduleHandle });
    expect(thermoAutoSchedule.getAttribute(Thermostat.id, 'activeScheduleHandle')).toEqual(otherScheduleHandle);

    // Test setActiveScheduleRequest command with an unknown schedule
    const invalidScheduleHandle = new Uint8Array([0xff]);
    await expect(thermoAutoSchedule.invokeBehaviorCommand('Thermostat', 'setActiveScheduleRequest', { scheduleHandle: invalidScheduleHandle })).rejects.toThrow();
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Command setActiveScheduleRequest called'));
    // The unknown schedule request must not corrupt the previously active schedule handle
    expect(thermoAutoSchedule.getAttribute(Thermostat.id, 'activeScheduleHandle')).toEqual(otherScheduleHandle);

    // Test subscriptions
    await invokeSubscribeHandler(thermoAutoSchedule, 'Thermostat', 'systemMode', Thermostat.SystemMode.Off, Thermostat.SystemMode.Auto);
    await invokeSubscribeHandler(thermoAutoSchedule, 'Thermostat', 'occupiedHeatingSetpoint', 2700, 2800);
    await invokeSubscribeHandler(thermoAutoSchedule, 'Thermostat', 'occupiedCoolingSetpoint', 1400, 1500);
    await invokeSubscribeHandler(thermoAutoSchedule, 'Thermostat', 'activeScheduleHandle', scheduleHandle, otherScheduleHandle);
    await invokeSubscribeHandler(thermoAutoSchedule, 'Thermostat', 'schedules', [], []);
  }, 60000);

  it('should execute the remaining thermostat, fan base and air conditioner callbacks', async () => {
    const thermoHeat = dynamicPlatform.getDeviceByName('Thermostat (Heat)');
    const thermoCool = dynamicPlatform.getDeviceByName('Thermostat (Cool)');
    const fanBase = dynamicPlatform.getDeviceByName('Fan base');
    const airConditioner = dynamicPlatform.getDeviceByName('Air Conditioner');

    expect(thermoHeat).toBeDefined();
    expect(thermoCool).toBeDefined();
    expect(fanBase).toBeDefined();
    expect(airConditioner).toBeDefined();
    if (!thermoHeat || !thermoCool || !fanBase || !airConditioner) return;

    vi.clearAllMocks();

    await invokeSubscribeHandler(thermoHeat, 'Thermostat', 'systemMode', Thermostat.SystemMode.Heat, Thermostat.SystemMode.Off);
    await invokeSubscribeHandler(thermoHeat, 'Thermostat', 'occupiedHeatingSetpoint', 2800, 2700);
    await invokeSubscribeHandler(thermoCool, 'Thermostat', 'systemMode', Thermostat.SystemMode.Cool, Thermostat.SystemMode.Off);
    await invokeSubscribeHandler(thermoCool, 'Thermostat', 'occupiedCoolingSetpoint', 1500, 1400);

    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Subscribe systemMode called with:', 'Heat');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Subscribe occupiedHeatingSetpoint called with:', 28);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Subscribe systemMode called with:', 'Cool');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Subscribe occupiedCoolingSetpoint called with:', 15);

    await invokeSubscribeHandler(fanBase, 'fanControl', 'fanMode', FanControl.FanMode.Auto, FanControl.FanMode.Off);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Fan mode changed from Off to Auto'));

    await airConditioner.executeCommandHandler('on', {}, 'onOff', {} as never, airConditioner);
    expect(airConditioner.getAttribute(Thermostat.id, 'localTemperature')).toBe(20 * 100);
    expect(airConditioner.getAttribute(FanControl.id, 'percentSetting')).toBe(50);

    await airConditioner.executeCommandHandler('off', {}, 'onOff', {} as never, airConditioner);
    expect(airConditioner.getAttribute(Thermostat.id, 'localTemperature')).toBeNull();
    expect(airConditioner.getAttribute(FanControl.id, 'percentSetting')).toBe(0);
  }, 60000);

  it('should execute basic video player commands', async () => {
    // Find the BasicVideoPlayer device
    const basicVideoPlayer = dynamicPlatform.getDeviceByName('BasicVideoPlayer');
    expect(basicVideoPlayer).toBeDefined();
    if (!basicVideoPlayer) return;

    // Test MediaPlayback commands
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.play', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command play called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.pause', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command pause called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.stop', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command stop called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.previous', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command previous called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.next', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command next called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.skipForward', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command skipForward called');
    await basicVideoPlayer.invokeBehaviorCommand('mediaPlayback', 'MediaPlayback.skipBackward', {});
    expect(loggerInfoSpy).toHaveBeenCalledWith('Command skipBackward called');

    // Test KeypadInput commands
    await basicVideoPlayer.invokeBehaviorCommand('keypadInput', 'KeypadInput.sendKey', { keyCode: KeypadInput.CecKeyCode.Down });
    expect(loggerInfoSpy).toHaveBeenCalledWith(`Command sendKey with ${KeypadInput.CecKeyCode.Down} called`);
  }, 60000);

  it('should call onConfigure', async () => {
    // Simulate a mode persisted by a controller: onConfigure must force the V2X mode again.
    const sessionId = Number(dynamicPlatform.evseV2x?.getAttribute('EnergyEvse', 'sessionId') ?? 0);
    await dynamicPlatform.evseV2x?.setAttribute('EnergyEvseMode', 'currentMode', 1);
    expect(dynamicPlatform.evseV2x?.getAttribute('EnergyEvseMode', 'currentMode')).toBe(1);
    await dynamicPlatform.onConfigure();
    expect(dynamicPlatform.evseV2x?.getAttribute('EnergyEvseMode', 'currentMode')).toBe(4);
    expect(dynamicPlatform.evseV2x?.getAttribute('EnergyEvse', 'maximumChargeCurrent')).toBe(16_000);
    expect(dynamicPlatform.evseV2x?.getAttribute('EnergyEvse', 'maximumDischargeCurrent')).toBe(16_000);
    expect(dynamicPlatform.evseV2x?.getAttribute('EnergyEvse', 'sessionId')).toBe(sessionId + 1);
    expect(dynamicPlatform.getDevices()).toHaveLength(79);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Configuring platform ${config.name}...`);

    await dynamicPlatform.executeIntervals(26, 10);

    expect(loggerLogSpy).toHaveBeenCalled();
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.WARN, expect.anything());
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.ERROR, expect.anything());
    expect(loggerLogSpy).not.toHaveBeenCalledWith(LogLevel.FATAL, expect.anything());
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 0');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 1');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 2');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 3');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 4');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 5');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 6');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 7');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 8');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, 'Appliances animation phase 9');
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Switch.SinglePress'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Switch.DoublePress'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Switch.LongPress'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Switch.Press'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Switch.Release'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Set lock lockState to Unlocked'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('Set lock lockState to Locked'));
  }, 60000);

  it('should update HeatDemand based on BoostState', async () => {
    // Verify the water heater exists
    const waterHeater = dynamicPlatform.getDeviceByName('Water Heater');
    expect(waterHeater).toBeDefined();
    expect(waterHeater?.hasClusterServer(WaterHeaterManagement.id)).toBe(true);

    // Initial state: BoostState = Inactive (0), HeatDemand should have immersionElement1=true, immersionElement2=false
    let boostState = waterHeater?.getAttribute(WaterHeaterManagement.id, 'boostState', waterHeater.log);
    let heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(boostState).toBeDefined();
    expect(heatDemand).toBeDefined();
    expect(heatDemand?.immersionElement1).toBe(true);
    expect(heatDemand?.immersionElement2).toBe(false);

    // Verify a full cycle starting from the current simulation phase.
    const estimatedHeatValues = [2_500_000, 2_000_000, 1_500_000];
    const initialEnergy = waterHeater?.getAttribute(WaterHeaterManagement.id, 'estimatedHeatRequired');
    const initialIndex = estimatedHeatValues.findIndex((value) => value === initialEnergy);
    expect(initialIndex).toBeGreaterThanOrEqual(0);
    for (let step = 1; step <= estimatedHeatValues.length; step++) {
      await dynamicPlatform.executeIntervals(1, 100);
      expect(waterHeater?.getAttribute(WaterHeaterManagement.id, 'estimatedHeatRequired')).toBe(estimatedHeatValues[(initialIndex + step) % estimatedHeatValues.length]);
    }

    // Set BoostState to Active (1)
    await waterHeater?.setAttribute(WaterHeaterManagement.id, 'boostState', 1, waterHeater.log);

    // Execute intervals to trigger HeatDemand update logic
    await dynamicPlatform.executeIntervals(1, 100);

    // HeatDemand should now have both stages: immersionElement1=true, immersionElement2=true
    heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(heatDemand?.immersionElement1).toBe(true);
    expect(heatDemand?.immersionElement2).toBe(true);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('BoostState: 1'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('boost'));

    // An active boost stops both elements at or above the target and resumes heating when the water cools.
    for (const temperature of [6000, 6100, 5000]) {
      await waterHeater?.setAttribute(Thermostat.id, 'localTemperature', temperature, waterHeater.log);
      await dynamicPlatform.executeIntervals(1, 100);
      heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
      const estimatedHeatRequired = waterHeater?.getAttribute(WaterHeaterManagement.id, 'estimatedHeatRequired');
      expect(temperature < 6000 ? estimatedHeatValues : [0]).toContain(estimatedHeatRequired);
      expect(heatDemand?.immersionElement1).toBe(temperature < 6000);
      expect(heatDemand?.immersionElement2).toBe(temperature < 6000);
      expect(waterHeater?.getAttribute(WaterHeaterManagement.id, 'boostState', waterHeater.log)).toBe(WaterHeaterManagement.BoostState.Active);
    }

    // Set BoostState back to Inactive (0)
    await waterHeater?.setAttribute(WaterHeaterManagement.id, 'boostState', 0, waterHeater.log);

    // Execute intervals to trigger HeatDemand update logic
    await dynamicPlatform.executeIntervals(1, 100);

    // HeatDemand should be back to normal: immersionElement1=true, immersionElement2=false
    heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(heatDemand?.immersionElement1).toBe(true);
    expect(heatDemand?.immersionElement2).toBe(false);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('BoostState: 0'));
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, expect.stringContaining('normal'));

    // With boost inactive and the mode set to Off, no heat source should be reported (Matter 1.6 §9.5.7.2).
    const supportedModes = waterHeater?.getAttribute(WaterHeaterMode.id, 'supportedModes', waterHeater.log) as { mode: number; modeTags: { value: number }[] }[];
    const offModeOption = supportedModes.find((mode) => mode.modeTags.some((tag) => tag.value === (WaterHeaterMode.ModeTag.Off as number)));
    expect(offModeOption).toBeDefined();
    const offMode = offModeOption?.mode ?? 0;
    await waterHeater?.setAttribute(WaterHeaterMode.id, 'currentMode', offMode, waterHeater.log);
    await dynamicPlatform.executeIntervals(1, 100);
    heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(heatDemand?.immersionElement1).toBe(false);
    expect(heatDemand?.immersionElement2).toBe(false);

    // §9.5.8.2.1: restoring an active mode resumes mode-controlled heating (water is still below the target setpoint).
    await waterHeater?.setAttribute(WaterHeaterMode.id, 'currentMode', 1, waterHeater.log);
    await dynamicPlatform.executeIntervals(1, 100);
    heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(heatDemand?.immersionElement1).toBe(true);
    expect(heatDemand?.immersionElement2).toBe(false);

    // Invalid local temperature: belowTarget defaults to true.
    await waterHeater?.setAttribute(Thermostat.id, 'localTemperature', Number.NaN, waterHeater.log);
    await dynamicPlatform.executeIntervals(1, 100);

    heatDemand = waterHeater?.getAttribute(WaterHeaterManagement.id, 'heatDemand', waterHeater.log);
    expect(heatDemand?.immersionElement1).toBe(true);
    expect(heatDemand?.immersionElement2).toBe(false);
  }, 60000);

  it('should simulate the Evse V2X discharge and recharge', async () => {
    const evse = dynamicPlatform.evseV2x;
    const sensor = evse?.getChildEndpointById('ElectricalSensor');
    if (!evse || !sensor) throw new Error('Evse V2X not found');
    // Only the Evse V2X interval, which is the last one added.
    const step = dynamicPlatform.intervals.at(-1)?.callback;
    const check = async (state: EnergyEvse.State, stateOfCharge: number, power: number): Promise<void> => {
      await step?.();
      expect(evse?.getAttribute(EnergyEvse.id, 'state')).toBe(state);
      expect(evse?.getAttribute(EnergyEvse.id, 'stateOfCharge')).toBe(stateOfCharge);
      expect(sensor?.getAttribute(ElectricalPowerMeasurement.id, 'activePower')).toBe(power);
      expect(sensor?.getAttribute(ElectricalPowerMeasurement.id, 'activeCurrent')).toBe(power / 230);
    };
    const energy = (name: string): number => Number(sensor?.getAttribute(ElectricalEnergyMeasurement.id, name)?.energy);
    const { PluggedInCharging, PluggedInDischarging, PluggedInDemand, PluggedInNoDemand } = EnergyEvse.State;
    const { EvStopped, EvseStopped } = EnergyEvse.EnergyTransferStoppedReason;
    const session = (name: string): number => Number(evse?.getAttribute(EnergyEvse.id, name));
    const sessionId = session('sessionId');
    // The events triggered by the simulation since the last call: those of the commands are triggered by matterbridge.
    const evseEventSpy = vi.spyOn(evse, 'triggerEvent');
    const events = (): unknown[] => evseEventSpy.mock.calls.splice(0).map(([, name, payload]) => [name, payload]);
    const started = (state: EnergyEvse.State, maximumCurrent: number, maximumDischargeCurrent: number): unknown => [
      'energyTransferStarted',
      { sessionId, state, maximumCurrent, maximumDischargeCurrent },
    ];
    const stopped = (state: EnergyEvse.State, reason: EnergyEvse.EnergyTransferStoppedReason, energyTransferred: number, energyDischarged: number): unknown => [
      'energyTransferStopped',
      { sessionId, state, reason, energyTransferred, energyDischarged },
    ];

    // Discharge down to 20%, then recharge
    await evse?.setAttribute(EnergyEvse.id, 'state', PluggedInDemand);
    await evse?.setAttribute(EnergyEvse.id, 'stateOfCharge', 22);
    const [duration, charged, discharged] = [session('sessionDuration'), session('sessionEnergyCharged'), session('sessionEnergyDischarged')];
    const exported = energy('cumulativeEnergyExported');
    const triggerEventSpy = vi.spyOn(sensor, 'triggerEvent');
    await check(PluggedInDischarging, 21, -3_680_000);
    await check(PluggedInDischarging, 20, -3_680_000);
    expect(energy('cumulativeEnergyExported')).toBe(exported + 1_200_000);
    const imported = energy('cumulativeEnergyImported');
    await check(PluggedInCharging, 21, 3_680_000);
    await check(PluggedInCharging, 22, 3_680_000);
    expect(energy('cumulativeEnergyImported')).toBe(imported + 1_200_000);
    expect(energy('cumulativeEnergyExported')).toBe(exported + 1_200_000);
    // Each event reports both measurements
    expect(triggerEventSpy).toHaveBeenCalledTimes(4);
    expect(triggerEventSpy).toHaveBeenLastCalledWith(
      ElectricalEnergyMeasurement.id,
      'cumulativeEnergyMeasured',
      {
        energyImported: expect.objectContaining({ energy: imported + 1_200_000 }),
        energyExported: expect.objectContaining({ energy: exported + 1_200_000 }),
      },
      evse?.log,
    );
    triggerEventSpy.mockRestore();
    expect(session('sessionDuration')).toBe(duration + 240);
    expect(session('sessionEnergyCharged')).toBe(charged + 1_200_000);
    expect(session('sessionEnergyDischarged')).toBe(discharged + 1_200_000);
    expect(events()).toEqual([started(PluggedInDischarging, 16_000, 16_000), stopped(PluggedInDischarging, EvStopped, 0, 1_200_000), started(PluggedInCharging, 16_000, 16_000)]);

    // Recharge up to 80%, then discharge
    await evse?.setAttribute(EnergyEvse.id, 'stateOfCharge', 79);
    await check(PluggedInCharging, 80, 3_680_000);
    await check(PluggedInDischarging, 79, -3_680_000);
    expect(events()).toEqual([stopped(PluggedInCharging, EvStopped, 1_800_000, 0), started(PluggedInDischarging, 16_000, 16_000)]);

    // Disable: the electrical sensor is updated before the next step
    const expectPower = async (power: number): Promise<void> => {
      await vi.waitFor(() => {
        expect(sensor?.getAttribute(ElectricalPowerMeasurement.id, 'activePower')).toBe(power);
        expect(sensor?.getAttribute(ElectricalPowerMeasurement.id, 'activeCurrent')).toBe(power / 230);
      });
    };
    await evse?.invokeBehaviorCommand(EnergyEvse.id, 'EnergyEvse.disable');
    expect(evse?.getAttribute(EnergyEvse.id, 'supplyState')).toBe(EnergyEvse.SupplyState.Disabled);
    await expectPower(0);
    await check(PluggedInDemand, 79, 0);
    expect(events()).toEqual([]);

    // EnableDischarging with a limit of 10 A: stop at 20%
    await evse?.invokeBehaviorCommand(EnergyEvse.id, 'EnergyEvse.enableDischarging', { dischargingEnabledUntil: null, maximumDischargeCurrent: 10_000 });
    expect(evse?.getAttribute(EnergyEvse.id, 'supplyState')).toBe(EnergyEvse.SupplyState.DischargingEnabled);
    await evse?.setAttribute(EnergyEvse.id, 'stateOfCharge', 21);
    await check(PluggedInDischarging, 20, -2_300_000);
    await check(PluggedInDemand, 20, 0);
    expect(events()).toEqual([started(PluggedInDischarging, 0, 10_000), stopped(PluggedInDischarging, EvStopped, 0, 600_000)]);

    // EnableCharging with a limit of 8 A: the charge starts at once and stops at 80%
    await evse?.invokeBehaviorCommand(EnergyEvse.id, 'EnergyEvse.disable');
    await evse?.invokeBehaviorCommand(EnergyEvse.id, 'EnergyEvse.enableCharging', { chargingEnabledUntil: null, minimumChargeCurrent: 6_000, maximumChargeCurrent: 8_000 });
    expect(evse?.getAttribute(EnergyEvse.id, 'supplyState')).toBe(EnergyEvse.SupplyState.ChargingEnabled);
    await expectPower(1_840_000);
    await evse?.setAttribute(EnergyEvse.id, 'stateOfCharge', 79);
    await check(PluggedInCharging, 80, 1_840_000);
    await check(PluggedInNoDemand, 80, 0);
    expect(events()).toEqual([stopped(PluggedInCharging, EvStopped, 600_000, 0)]);

    // Both enabled with the limits of the circuit (32 A): the vehicle is limited to 16 A
    await evse?.invokeBehaviorCommand(EnergyEvse.id, 'EnergyEvse.enableDischarging', { dischargingEnabledUntil: null, maximumDischargeCurrent: 32_000 });
    expect(evse?.getAttribute(EnergyEvse.id, 'supplyState')).toBe(EnergyEvse.SupplyState.Enabled);

    // Outside the V2X mode the vehicle never discharges
    await evse?.setAttribute(EnergyEvseMode.id, 'currentMode', 1);
    await check(PluggedInNoDemand, 80, 0);
    await evse?.setAttribute(EnergyEvseMode.id, 'currentMode', 4);
    await check(PluggedInDischarging, 79, -3_680_000);
    expect(events()).toEqual([started(PluggedInDischarging, 8_000, 32_000)]);

    // Leaving the V2X mode while discharging: the Evse stops the discharge, then the vehicle recharges
    await evse?.setAttribute(EnergyEvseMode.id, 'currentMode', 1);
    await check(PluggedInCharging, 80, 1_840_000);
    expect(events()).toEqual([stopped(PluggedInDischarging, EvseStopped, 0, 600_000), started(PluggedInCharging, 8_000, 32_000)]);
    await evse?.setAttribute(EnergyEvseMode.id, 'currentMode', 4);
    // Matter accepted the payload of each event
    expect(evseEventSpy.mock.settledResults).toHaveLength(11);
    expect(evseEventSpy.mock.settledResults.every((result) => result.value === true)).toBe(true);
    evseEventSpy.mockRestore();
  }, 60000);

  it('should call onShutdown with reason', async () => {
    await dynamicPlatform.onShutdown('Test reason');
    expect(dynamicPlatform.getDevices()).toHaveLength(0);
    expect(loggerLogSpy).toHaveBeenCalledWith(LogLevel.INFO, `Shutting down platform ${config.name} with reason: Test reason...`);
  }, 60000);
});
