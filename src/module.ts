/**
 * @file src/module.ts
 * @description This file contains the class ExampleMatterbridgeDynamicPlatform.
 * @author Luca Liguori
 * @created 2024-02-28
 * @version 2.0.0
 * @license Apache-2.0
 *
 * Copyright 2023, 2024, 2025, 2026 Luca Liguori.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/* oxlint-disable complexity */
/* oxlint-disable max-lines */
/* oxlint-disable max-lines-per-function */

import {
  aggregator,
  airPurifier,
  airQualitySensor,
  bridgedNode,
  colorTemperatureLight,
  contactSensor,
  windowCovering,
  dimmableLight,
  mountedDimmableLoadControl,
  dimmablePlugInUnit,
  doorLock,
  electricalSensor,
  extendedColorLight,
  fan,
  flowSensor,
  genericSwitch,
  getSemtag,
  humiditySensor,
  lightSensor,
  MatterbridgeDynamicPlatform,
  MatterbridgeEndpoint,
  modeSelect,
  occupancySensor,
  onOffLight,
  mountedOnOffControl,
  onOffPlugInUnit,
  onOffLightSwitch,
  type PlatformConfig,
  type PlatformMatterbridge,
  powerSource,
  pressureSensor,
  pump,
  rainSensor,
  smokeCoAlarm,
  temperatureSensor,
  thermostat,
  waterFreezeDetector,
  waterLeakDetector,
  waterValve,
} from 'matterbridge';
import {
  AirConditioner,
  BasicVideoPlayer,
  BatteryStorage,
  type CastingVideoPlayer,
  Closure,
  Cooktop,
  Dishwasher,
  Evse,
  ExtractorHood,
  HeatPump,
  IrrigationSystem,
  LaundryDryer,
  LaundryWasher,
  MicrowaveOven,
  Oven,
  Refrigerator,
  RoboticVacuumCleaner,
  SoilSensor,
  SolarPower,
  Speaker,
  WaterHeater,
} from 'matterbridge/devices';
import { type AnsiLogger, debugStringify } from 'matterbridge/logger';
import {
  ClosureCoveringTag,
  ClosurePanelTag,
  ClosureTag,
  ClosureWindowTag,
  CommonAreaNamespaceTag,
  CommonLocationTag,
  CommonNumberTag,
  CommonPositionTag,
  RefrigeratorTag,
  SwitchesTag,
  UINT16_MAX,
  UINT32_MAX,
} from 'matterbridge/matter';
// import { ThermostatServer } from 'matterbridge/matter/behaviors';
import {
  AirQuality,
  BooleanState,
  BridgedDeviceBasicInformation,
  CarbonDioxideConcentrationMeasurement,
  CarbonMonoxideConcentrationMeasurement,
  ClosureControl,
  ClosureDimension,
  ColorControl,
  DeviceEnergyManagement,
  DoorLock,
  ElectricalEnergyMeasurement,
  ElectricalPowerMeasurement,
  EnergyEvse,
  EnergyEvseMode,
  FanControl,
  FlowMeasurement,
  FormaldehydeConcentrationMeasurement,
  Identify,
  IlluminanceMeasurement,
  LevelControl,
  NitrogenDioxideConcentrationMeasurement,
  OccupancySensing,
  OnOff,
  OperationalState,
  OvenMode,
  OzoneConcentrationMeasurement,
  Pm1ConcentrationMeasurement,
  Pm10ConcentrationMeasurement,
  Pm25ConcentrationMeasurement,
  PowerSource,
  PressureMeasurement,
  RadonConcentrationMeasurement,
  RelativeHumidityMeasurement,
  RvcCleanMode,
  RvcOperationalState,
  RvcRunMode,
  SmokeCoAlarm,
  TemperatureMeasurement,
  Thermostat,
  TotalVolatileOrganicCompoundsConcentrationMeasurement,
  WaterHeaterManagement,
  WaterHeaterMode,
  WindowCovering,
} from 'matterbridge/matter/clusters';
import { fireAndForget, getEnumDescription, isValidBoolean, isValidNumber, isValidObject, isValidString, luxToMatter, matterToLux, parseVersionString } from 'matterbridge/utils';

export type DynamicPlatformConfig = PlatformConfig & {
  whiteList: string[];
  blackList: string[];
  useInterval: boolean;
  enableServerRvc: boolean;
};

enum EvseDirection {
  Discharging = -1,
  Idle = 0,
  Charging = 1,
}

/** Maximum current of the vehicle simulated by the Evse V2X device, in mA. */
const EVSE_V2X_MAX_CURRENT = 16_000;

/**
 * This is the standard interface for Matterbridge plugins.
 * Each plugin should export a default function that follows this signature.
 *
 * @param {PlatformMatterbridge} matterbridge - The Matterbridge instance.
 * @param {AnsiLogger} log - The logger instance.
 * @param {DynamicPlatformConfig} config - The platform configuration.
 * @returns {ExampleMatterbridgeDynamicPlatform} The initialized platform.
 */
export default function initializePlugin(matterbridge: PlatformMatterbridge, log: AnsiLogger, config: DynamicPlatformConfig): ExampleMatterbridgeDynamicPlatform {
  return new ExampleMatterbridgeDynamicPlatform(matterbridge, log, config);
}

export class ExampleMatterbridgeDynamicPlatform extends MatterbridgeDynamicPlatform {
  door: MatterbridgeEndpoint | undefined;
  occupancy: MatterbridgeEndpoint | undefined;
  illuminance: MatterbridgeEndpoint | undefined;
  temperature: MatterbridgeEndpoint | undefined;
  humidity: MatterbridgeEndpoint | undefined;
  pressure: MatterbridgeEndpoint | undefined;
  flow: MatterbridgeEndpoint | undefined;
  soil: MatterbridgeEndpoint | undefined;
  irrigation: IrrigationSystem | undefined;
  irrigationSystem: IrrigationSystem | undefined;
  closureGarageDoor: Closure | undefined;
  closureVenetianBlind: Closure | undefined;
  closureSlidingGate: MatterbridgeEndpoint | undefined;
  closureRoofWindow: MatterbridgeEndpoint | undefined;
  select: MatterbridgeEndpoint | undefined;
  climate: MatterbridgeEndpoint | undefined;
  switch: MatterbridgeEndpoint | undefined;
  mountedOnOffSwitch: MatterbridgeEndpoint | undefined;
  mountedDimmerSwitch: MatterbridgeEndpoint | undefined;
  mountedOnOffSwitchLegacy: MatterbridgeEndpoint | undefined;
  mountedDimmerSwitchLegacy: MatterbridgeEndpoint | undefined;
  lightOnOff: MatterbridgeEndpoint | undefined;
  dimmer: MatterbridgeEndpoint | undefined;
  light: MatterbridgeEndpoint | undefined;
  lightXY: MatterbridgeEndpoint | undefined;
  lightHS: MatterbridgeEndpoint | undefined;
  lightCT: MatterbridgeEndpoint | undefined;
  outlet: MatterbridgeEndpoint | undefined;
  outletEnergy: MatterbridgeEndpoint | undefined;
  outletEnergyApparent: MatterbridgeEndpoint | undefined;
  smartOutlet: MatterbridgeEndpoint | undefined;
  smartBridgedOutlet: MatterbridgeEndpoint | undefined;
  coverLift: MatterbridgeEndpoint | undefined;
  coverLiftTilt: MatterbridgeEndpoint | undefined;
  lock: MatterbridgeEndpoint | undefined;
  userPinLock: MatterbridgeEndpoint | undefined;
  scheduleLock: MatterbridgeEndpoint | undefined;
  rfidLock: MatterbridgeEndpoint | undefined;
  thermoAuto: MatterbridgeEndpoint | undefined;
  thermoAutoOccupancy: MatterbridgeEndpoint | undefined;
  thermoAutoPresets: MatterbridgeEndpoint | undefined;
  thermoAutoSuggestions: MatterbridgeEndpoint | undefined;
  thermoAutoSchedules: MatterbridgeEndpoint | undefined;
  thermoHeat: MatterbridgeEndpoint | undefined;
  thermoCool: MatterbridgeEndpoint | undefined;
  fanBase: MatterbridgeEndpoint | undefined;
  fanOnHigh: MatterbridgeEndpoint | undefined;
  fanDefault: MatterbridgeEndpoint | undefined;
  fanComplete: MatterbridgeEndpoint | undefined;
  waterLeak: MatterbridgeEndpoint | undefined;
  waterFreeze: MatterbridgeEndpoint | undefined;
  rain: MatterbridgeEndpoint | undefined;
  smokeCo: MatterbridgeEndpoint | undefined;
  smokeOnly: MatterbridgeEndpoint | undefined;
  coOnly: MatterbridgeEndpoint | undefined;
  airQuality: MatterbridgeEndpoint | undefined;
  airPurifier: MatterbridgeEndpoint | undefined;
  pump: MatterbridgeEndpoint | undefined;
  valve: MatterbridgeEndpoint | undefined;
  momentarySwitch: MatterbridgeEndpoint | undefined;
  latchingSwitch: MatterbridgeEndpoint | undefined;
  vacuum: MatterbridgeEndpoint | undefined;
  roboticVacuum: MatterbridgeEndpoint | undefined;
  waterHeater: MatterbridgeEndpoint | undefined;
  evse: MatterbridgeEndpoint | undefined;
  evseV2x: MatterbridgeEndpoint | undefined;
  /** Energy transferred by the Evse V2X device since the last EnergyTransferStarted event, in mWh. */
  private evseV2xTransferEnergy = 0;
  laundryWasher: MatterbridgeEndpoint | undefined;
  laundryDryer: MatterbridgeEndpoint | undefined;
  dishwasher: MatterbridgeEndpoint | undefined;
  extractorHood: MatterbridgeEndpoint | undefined;
  solarPower: SolarPower | undefined;
  batteryStorage: MatterbridgeEndpoint | undefined;
  heatPump: MatterbridgeEndpoint | undefined;
  microwaveOven: MatterbridgeEndpoint | undefined;
  oven: Oven | undefined;
  cooktop: Cooktop | undefined;
  refrigerator: Refrigerator | undefined;
  airConditioner: AirConditioner | undefined;
  basicVideoPlayer: BasicVideoPlayer | undefined;
  castingVideoPlayer: CastingVideoPlayer | undefined;
  speaker: Speaker | undefined;

  phase: number = 0;
  genericSwitchLastEvent: 'Single' | 'Double' | 'Long' | 'Press' | 'Release' = 'Release';

  intervalOnOff = false;
  intervalLevel = 1;
  intervalColorTemperature = 147;

  fanModeLookup = ['Off', 'Low', 'Medium', 'High', 'On', 'Auto', 'Smart'];
  fanDirectionLookup = ['Forward', 'Reverse'];

  constructor(
    matterbridge: PlatformMatterbridge,
    log: AnsiLogger,
    override config: DynamicPlatformConfig,
  ) {
    super(matterbridge, log, config);

    // Verify that Matterbridge is the correct version
    if (typeof this.verifyMatterbridgeVersion !== 'function' || !this.verifyMatterbridgeVersion('3.11.0')) {
      throw new Error(
        `This plugin requires Matterbridge version >= "3.11.0". Please update Matterbridge from ${this.matterbridge.matterbridgeVersion} to the latest version in the frontend.`,
      );
    }

    this.log.info(`Initializing platform ${this.config.name}...`);
  }

  override async onStart(reason?: string): Promise<void> {
    this.log.info(`Starting platform ${this.config.name} with reason: ${reason ?? 'no reason provided'}...`);

    // Wait for the platform to start
    await this.ready;
    await this.clearSelect();

    // *********************** Create a door device ***********************
    this.door = new MatterbridgeEndpoint([contactSensor, bridgedNode, powerSource], { id: 'Door' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Door', 'DOO00001', 0xfff1, 'Matterbridge', 'Matterbridge Door')
      .createDefaultBooleanStateClusterServer(true)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(90, PowerSource.BatChargeLevel.Ok, 2990, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.door = await this.addDevice(this.door);

    // *********************** Create an occupancy device ***********************
    this.occupancy = new MatterbridgeEndpoint([occupancySensor, bridgedNode, powerSource], { id: 'Occupancy' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Occupancy', 'OCC00002', 0xfff1, 'Matterbridge', 'Matterbridge Occupancy')
      .createDefaultOccupancySensingClusterServer(false)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(70, PowerSource.BatChargeLevel.Ok, 2950, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.occupancy = await this.addDevice(this.occupancy);

    // *********************** Create an illuminance device ***********************
    this.illuminance = new MatterbridgeEndpoint([lightSensor, bridgedNode, powerSource], { id: 'Illuminance' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Illuminance', 'ILL00003', 0xfff1, 'Matterbridge', 'Matterbridge Illuminance')
      .createDefaultIlluminanceMeasurementClusterServer(luxToMatter(1))
      .createDefaultPowerSourceReplaceableBatteryClusterServer(80, PowerSource.BatChargeLevel.Ok, 3100, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.illuminance = await this.addDevice(this.illuminance);

    // *********************** Create an temperature device ***********************
    this.temperature = new MatterbridgeEndpoint([temperatureSensor, bridgedNode, powerSource], { id: 'Temperature' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Temperature', 'TEM00004', 0xfff1, 'Matterbridge', 'Matterbridge Temperature')
      .createDefaultTemperatureMeasurementClusterServer(1000)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(80, PowerSource.BatChargeLevel.Ok, 3100, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.temperature = await this.addDevice(this.temperature);

    // *********************** Create an humidity device ***********************
    this.humidity = new MatterbridgeEndpoint([humiditySensor, bridgedNode, powerSource], { id: 'Humidity' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Humidity', 'HUM00005', 0xfff1, 'Matterbridge', 'Matterbridge Humidity')
      .createDefaultRelativeHumidityMeasurementClusterServer(1000)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(80, PowerSource.BatChargeLevel.Ok, 3100, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.humidity = await this.addDevice(this.humidity);

    // *********************** Create a pressure device ***********************
    this.pressure = new MatterbridgeEndpoint([pressureSensor, bridgedNode, powerSource], { id: 'Pressure' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Pressure', 'PRE00006', 0xfff1, 'Matterbridge', 'Matterbridge Pressure')
      .createDefaultPressureMeasurementClusterServer(9000)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(80, PowerSource.BatChargeLevel.Ok, 3050, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.pressure = await this.addDevice(this.pressure);

    // *********************** Create a flow device ***********************
    this.flow = new MatterbridgeEndpoint([flowSensor, bridgedNode, powerSource], { id: 'Flow' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Flow', 'FLO00007', 0xfff1, 'Matterbridge', 'Matterbridge Flow')
      .createDefaultFlowMeasurementClusterServer(10)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(80, PowerSource.BatChargeLevel.Ok, 3050, 'AA', 1, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();

    this.flow = await this.addDevice(this.flow);

    // *********************** Create a SoilSensor device ***********************
    this.soil = new SoilSensor('Soil Sensor', 'SOI000067', { soilMoistureMeasuredValue: 45, temperatureMeasuredValue: 3500, batteryPowered: true });

    this.soil = await this.addDevice(this.soil);

    // *********************** Create a IrrigationSystem device ***********************
    this.irrigation = new IrrigationSystem('Irrigation System', 'IRR000068', { batteryPowered: true, flowMeasuredValue: 15 }).addZone(
      CommonNumberTag.One,
      undefined,
      undefined,
      2000,
      true,
    );

    this.irrigation = await this.addDevice(this.irrigation);

    // *********************** Create a IrrigationSystem device with 4 zones ***********************
    this.irrigationSystem = new IrrigationSystem('Irrigation System 4 zones', 'IRR000069', { flowMeasuredValue: 60 })
      .addZone(CommonNumberTag.One, undefined, undefined, 2000, true)
      .addZone(CommonNumberTag.Two, undefined, undefined, 2000, true)
      .addZone(CommonNumberTag.Three, undefined, undefined, 2000, true)
      .addZone(CommonNumberTag.Four, undefined, undefined, 2000, true);

    this.irrigationSystem = await this.addDevice(this.irrigationSystem);

    // *********************** Create a garage door Closure device ***********************
    this.closureGarageDoor = new Closure('Garage Door', 'GAR000071', {
      tagList: [getSemtag(ClosureTag.GarageDoor)],
      movementDuration: 2000, // Simulate a 2 second movement duration for demo purposes
    });

    this.closureGarageDoor = await this.addDevice(this.closureGarageDoor);

    // MoveTo is a parent ClosureControl command
    this.closureGarageDoor?.addCommandHandler('ClosureControl.moveTo', ({ request: { position, latch, speed } }) => {
      this.closureGarageDoor?.log.info(`Command moveTo called position:${position} latch:${latch} speed:${speed}`);
    });

    // Stop is a parent ClosureControl command
    this.closureGarageDoor?.addCommandHandler('ClosureControl.stop', () => {
      this.closureGarageDoor?.log.info('Command stop called');
    });

    // *********************** Create a sliding gate Closure device ***********************
    this.closureSlidingGate = new Closure('Sliding Gate', 'GAT000073', {
      tagList: [getSemtag(ClosureTag.Gate)],
      movementDuration: 2000,
      motionLatching: true,
      speed: true,
      pedestrian: true,
    });

    this.closureSlidingGate = await this.addDevice(this.closureSlidingGate);

    this.closureSlidingGate?.addCommandHandler('ClosureControl.moveTo', ({ request: { position, latch, speed } }) => {
      this.closureSlidingGate?.log.info(`Command moveTo called position:${position} latch:${latch} speed:${speed}`);
    });

    this.closureSlidingGate?.addCommandHandler('ClosureControl.stop', () => {
      this.closureSlidingGate?.log.info('Command stop called');
    });

    // *********************** Create a roof window Closure device ***********************
    this.closureRoofWindow = new Closure('Roof Window', 'ROO000074', {
      tagList: [getSemtag(ClosureTag.Window), getSemtag(ClosureWindowTag.Roof)],
      movementDuration: 2000,
      motionLatching: true,
      speed: true,
      ventilation: true,
    });

    this.closureRoofWindow = await this.addDevice(this.closureRoofWindow);

    this.closureRoofWindow?.addCommandHandler('ClosureControl.moveTo', ({ request: { position, latch, speed } }) => {
      this.closureRoofWindow?.log.info(`Command moveTo called position:${position} latch:${latch} speed:${speed}`);
    });

    this.closureRoofWindow?.addCommandHandler('ClosureControl.stop', () => {
      this.closureRoofWindow?.log.info('Command stop called');
    });

    // *********************** Create a venetian blind Closure device with Lift and Tilt panels ***********************
    this.closureVenetianBlind = new Closure('Venetian Blind', 'VEN000072', {
      tagList: [getSemtag(ClosureTag.Covering), getSemtag(ClosureCoveringTag.Venetian)],
    });
    const closureVenetianBlindLift = this.closureVenetianBlind.addPanel('Lift', [getSemtag(ClosurePanelTag.Lift)], 'lift');
    const closureVenetianBlindTilt = this.closureVenetianBlind.addPanel('Tilt', [getSemtag(ClosurePanelTag.Tilt)], 'tilt');

    this.closureVenetianBlind = await this.addDevice(this.closureVenetianBlind);

    // Per the Matter spec (§5.4.4 / §5.5.4), a Closure's overall state and its ClosureDimension panels' state are
    // associated: a MoveTo on the parent must drive every panel to a matching target, and the parent's overall
    // state must reflect once all panels have reached their own target. These helpers keep the parent and the
    // Lift/Tilt panels of the venetian blind in sync in both directions.
    // Tracks the pending "reach target" timer per panel and the pending parent-to-panel sync timer, so a new
    // moveTo/setTarget command cancels any stale timer instead of letting it fire later with an outdated target.
    const closurePanelReachTimeouts = new Map<MatterbridgeEndpoint, NodeJS.Timeout>();
    let closureVenetianBlindMoveTimeout: NodeJS.Timeout | undefined;

    // Used by both MoveTo and Stop so superseded or stopped simulated movement cannot complete later.
    const clearClosureVenetianBlindTimeouts = (): void => {
      clearTimeout(closureVenetianBlindMoveTimeout);
      closureVenetianBlindMoveTimeout = undefined;
      for (const pending of closurePanelReachTimeouts.values()) clearTimeout(pending);
      closurePanelReachTimeouts.clear();
    };

    // Rolls the Lift/Tilt panels' reached position back up into the parent's overall ClosureControl state, once
    // both panels are no longer moving. Uses the Lift panel's position as the representative overall open/closed amount.
    const syncClosureVenetianBlindFromPanels = (): void => {
      const liftTarget = closureVenetianBlindLift.getAttribute(ClosureDimension, 'targetState');
      const liftCurrent = closureVenetianBlindLift.getAttribute(ClosureDimension, 'currentState');
      const tiltTarget = closureVenetianBlindTilt.getAttribute(ClosureDimension, 'targetState');
      const tiltCurrent = closureVenetianBlindTilt.getAttribute(ClosureDimension, 'currentState');
      // v8 ignore next -- defensive check for panel target and current states
      if (!liftTarget || !liftCurrent || !tiltTarget || !tiltCurrent) return;
      if (liftCurrent.position !== liftTarget.position || tiltCurrent.position !== tiltTarget.position) return; // still moving

      const overallPosition =
        liftCurrent.position === 0
          ? ClosureControl.CurrentPosition.FullyOpened
          : liftCurrent.position === 10000
            ? ClosureControl.CurrentPosition.FullyClosed
            : ClosureControl.CurrentPosition.PartiallyOpened;

      void this.closureVenetianBlind?.setAttribute(ClosureControl, 'mainState', ClosureControl.MainState.Stopped, this.closureVenetianBlind.log);
      void this.closureVenetianBlind?.setAttribute(
        ClosureControl,
        'overallCurrentState',
        { position: overallPosition, secureState: liftCurrent.position === 10000 },
        this.closureVenetianBlind?.log,
      );
    };

    // Simulates a panel physically reaching its ClosureDimension.targetState, then re-syncs the parent Closure.
    const simulateClosurePanelReachingTarget = (panel: MatterbridgeEndpoint): void => {
      clearTimeout(closurePanelReachTimeouts.get(panel));
      /* v8 ignore start -- Demo timer simulates panel movement completion. */
      const currentStateTimeout = setTimeout(() => {
        void (async (): Promise<void> => {
          const targetState = panel.getAttribute(ClosureDimension, 'targetState');
          if (targetState === undefined || targetState === null) return;
          // Await the write so the parent sync below reads the panel's just-committed currentState, not a stale value.
          await panel.setAttribute(ClosureDimension, 'currentState', targetState, panel.log);
          syncClosureVenetianBlindFromPanels();
        })();
      }, 1000).unref();
      closurePanelReachTimeouts.set(panel, currentStateTimeout);
      /* v8 ignore stop */
    };

    // Parent MoveTo drives the child panels by mirroring the resolved overall target into each panel's targetState.
    // Direct controller commands to a panel still arrive through ClosureDimension.setTarget below.
    const moveClosurePanelTo = (panel: MatterbridgeEndpoint, position: number): void => {
      void panel.setAttribute(ClosureDimension, 'targetState', { position }, panel.log);
      simulateClosurePanelReachingTarget(panel);
    };

    // MoveTo is a parent ClosureControl command; the mainState and overallTargetState attributes are set by MatterbridgeClosureControlServer
    this.closureVenetianBlind?.addCommandHandler('ClosureControl.moveTo', ({ request: { position, latch, speed }, attributes }) => {
      this.closureVenetianBlind?.log.info(`Command moveTo called position:${position} latch:${latch} speed:${speed}`);
      attributes.countdownTime = 1; // We simulate a 1 second movement for demo purposes, so set the countdownTime to 1 second.
      clearClosureVenetianBlindTimeouts();
      /* v8 ignore start -- Demo timer waits for MatterbridgeClosureControlServer to commit the resolved overallTargetState. */
      closureVenetianBlindMoveTimeout = setTimeout(() => {
        void this.closureVenetianBlind?.setAttribute(ClosureControl, 'countdownTime', 0, this.closureVenetianBlind.log);
        closureVenetianBlindMoveTimeout = undefined;
        const targetState = this.closureVenetianBlind?.getAttribute(ClosureControl, 'overallTargetState');
        if (targetState === undefined || targetState === null || targetState.position === undefined || targetState.position === null) return;
        const panelPercent = this.closureVenetianBlind?.targetPositionToTargetPercent(targetState.position);
        if (panelPercent === undefined) return;
        moveClosurePanelTo(closureVenetianBlindLift, panelPercent);
        moveClosurePanelTo(closureVenetianBlindTilt, panelPercent);
      }, 1000).unref();
      /* v8 ignore stop */
    });

    // Stop is a parent ClosureControl command; cancel the simulated child panel movement it started.
    this.closureVenetianBlind?.addCommandHandler('ClosureControl.stop', () => {
      this.closureVenetianBlind?.log.info('Command stop called');
      clearClosureVenetianBlindTimeouts();
    });

    // The targetState attribute is set by MatterbridgeClosureDimensionServer; simulate each panel reaching its
    // target and roll the result back up into the parent Closure's overall state (see syncClosureVenetianBlindFromPanels above).
    const addClosurePanelSetTargetSimulation = (panel: MatterbridgeEndpoint): void => {
      panel.addCommandHandler('ClosureDimension.setTarget', ({ request: { position, latch, speed } }) => {
        panel.log.info(`Command setTarget called position:${position} latch:${latch} speed:${speed}`);
        simulateClosurePanelReachingTarget(panel);
      });
    };
    addClosurePanelSetTargetSimulation(closureVenetianBlindLift);
    addClosurePanelSetTargetSimulation(closureVenetianBlindTilt);

    // Step behaves like setTarget for simulation purposes: MatterbridgeClosureDimensionServer resolves the
    // requested step into a new targetState.position, so the same reach-target simulation applies here too.
    const addClosurePanelStepSimulation = (panel: MatterbridgeEndpoint): void => {
      panel.addCommandHandler('ClosureDimension.step', ({ request: { direction, numberOfSteps, speed } }) => {
        panel.log.info(`Command step called direction:${direction} numberOfSteps:${numberOfSteps} speed:${speed}`);
        simulateClosurePanelReachingTarget(panel);
      });
    };
    addClosurePanelStepSimulation(closureVenetianBlindLift);
    addClosurePanelStepSimulation(closureVenetianBlindTilt);

    // *********************** Create a compound climate device ***********************
    this.climate = new MatterbridgeEndpoint([bridgedNode, powerSource], { id: 'Climate' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Climate', 'CLI00008', 0xfff1, 'Matterbridge', 'Matterbridge Climate')
      .createDefaultPowerSourceReplaceableBatteryClusterServer(90, PowerSource.BatChargeLevel.Ok, 2990, '2 x AA', 2, PowerSource.BatReplaceability.UserReplaceable)
      .addRequiredClusterServers();
    fireAndForget(this.climate.addFixedLabel('composed', 'Compound device'), this.log, `Failed to add fixed label`);
    this.climate.addChildDeviceType('Temperature', temperatureSensor).createDefaultTemperatureMeasurementClusterServer(2100, -5000, 10000).addRequiredClusterServers();
    this.climate.addChildDeviceType('Humidity', humiditySensor).createDefaultRelativeHumidityMeasurementClusterServer(5000, 0, 10000).addRequiredClusterServers();
    this.climate.addChildDeviceType('Pressure', pressureSensor).createDefaultPressureMeasurementClusterServer(9000).addRequiredClusterServers();

    this.climate = await this.addDevice(this.climate);

    // *********************** Create a select device ***********************
    this.select = new MatterbridgeEndpoint([modeSelect, bridgedNode, powerSource], { id: 'Select' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Select', 'SEL00009', 0xfff1, 'Matterbridge', 'Matterbridge Select')
      .createDefaultModeSelectClusterServer(
        'Night mode',
        [
          { label: 'Led ON', mode: 1, semanticTags: [] },
          { label: 'Led OFF', mode: 2, semanticTags: [] },
        ],
        1,
        1,
      )
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.select = await this.addDevice(this.select);

    this.select?.addCommandHandler('changeToMode', ({ request: { newMode } }) => {
      this.log.info(`Command changeToMode called newMode:${newMode}`);
    });

    // *********************** Create a switch device ***********************
    this.switch = new MatterbridgeEndpoint([onOffLightSwitch, bridgedNode, powerSource], { id: 'Switch' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Switch', 'SWI00010', 0xfff1, 'Matterbridge', 'Matterbridge Switch')
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusters();

    // Extraneous cluster added for Apple Home compatibility. When running in test mode, this cluster is not added to avoid chip test failure.
    // v8 ignore else - extraneous cluster for Apple Home compatibility
    if (process.env.MATTERBRIDGE_CHIP_TEST !== '1') {
      this.switch.createDefaultOnOffClusterServer();
    }

    this.switch = await this.addDevice(this.switch);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.switch?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.switch?.addCommandHandler('on', () => {
      this.switch?.log.info('Command on called');
    });
    this.switch?.addCommandHandler('off', () => {
      this.switch?.log.info('Command off called');
    });

    // *********************** Create a mounted onOff switch device ***********************
    this.mountedOnOffSwitch = new MatterbridgeEndpoint([mountedOnOffControl, bridgedNode, powerSource], { id: 'mountedOnOffControl' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('OnOff Mounted Switch', 'OMS00011', 0xfff1, 'Matterbridge', 'Matterbridge OnOff Mounted Switch')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.mountedOnOffSwitch = await this.addDevice(this.mountedOnOffSwitch);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.mountedOnOffSwitch?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.mountedOnOffSwitch?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.mountedOnOffSwitch?.addCommandHandler('on', () => {
      this.mountedOnOffSwitch?.log.info('Command on called');
    });
    this.mountedOnOffSwitch?.addCommandHandler('off', () => {
      this.mountedOnOffSwitch?.log.info('Command off called');
    });

    // *********************** Create a legacy mounted onOff switch device ***********************
    this.mountedOnOffSwitchLegacy = new MatterbridgeEndpoint(
      [mountedOnOffControl, onOffPlugInUnit, bridgedNode, powerSource],
      { id: 'OnOffMountedSwitchLegacy' },
      this.config.debug,
    )
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('OnOff Mounted Switch Legacy', 'OMSL00011', 0xfff1, 'Matterbridge', 'Matterbridge OnOff Mounted Switch Legacy')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.mountedOnOffSwitchLegacy = await this.addDevice(this.mountedOnOffSwitchLegacy);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.mountedOnOffSwitchLegacy?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.mountedOnOffSwitchLegacy?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.mountedOnOffSwitchLegacy?.addCommandHandler('on', () => {
      this.mountedOnOffSwitchLegacy?.log.info('Command on called');
    });
    this.mountedOnOffSwitchLegacy?.addCommandHandler('off', () => {
      this.mountedOnOffSwitchLegacy?.log.info('Command off called');
    });

    // *********************** Create a mounted dimmer switch device ***********************
    this.mountedDimmerSwitch = new MatterbridgeEndpoint([mountedDimmableLoadControl, bridgedNode, powerSource], { id: 'DimmerMountedSwitch' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Dimmer Mounted Switch', 'DMS00012', 0xfff1, 'Matterbridge', 'Matterbridge Dimmer Mounted Switch')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.mountedDimmerSwitch = await this.addDevice(this.mountedDimmerSwitch);

    // The cluster attributes are set by MatterbridgeOnOffServer and MatterbridgeLevelControlServer
    this.mountedDimmerSwitch?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.mountedDimmerSwitch?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.mountedDimmerSwitch?.addCommandHandler('on', () => {
      this.mountedDimmerSwitch?.log.info('Command on called');
    });
    this.mountedDimmerSwitch?.addCommandHandler('off', () => {
      this.mountedDimmerSwitch?.log.info('Command off called');
    });
    this.mountedDimmerSwitch?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.mountedDimmerSwitch?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.mountedDimmerSwitch?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.mountedDimmerSwitch?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });

    // *********************** Create a legacy mounted dimmer switch device ***********************
    this.mountedDimmerSwitchLegacy = new MatterbridgeEndpoint(
      [mountedDimmableLoadControl, dimmablePlugInUnit, bridgedNode, powerSource],
      { id: 'DimmerMountedSwitchLegacy' },
      this.config.debug,
    )
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Dimmer Mounted Switch Legacy', 'DMSL00012', 0xfff1, 'Matterbridge', 'Matterbridge Dimmer Mounted Switch Legacy')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.mountedDimmerSwitchLegacy = await this.addDevice(this.mountedDimmerSwitchLegacy);

    // The cluster attributes are set by MatterbridgeOnOffServer and MatterbridgeLevelControlServer
    this.mountedDimmerSwitchLegacy?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.mountedDimmerSwitchLegacy?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.mountedDimmerSwitchLegacy?.addCommandHandler('on', () => {
      this.mountedDimmerSwitchLegacy?.log.info('Command on called');
    });
    this.mountedDimmerSwitchLegacy?.addCommandHandler('off', () => {
      this.mountedDimmerSwitchLegacy?.log.info('Command off called');
    });
    this.mountedDimmerSwitchLegacy?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.mountedDimmerSwitchLegacy?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.mountedDimmerSwitchLegacy?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.mountedDimmerSwitchLegacy?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });

    // *********************** Create a on off light device ***********************
    this.lightOnOff = new MatterbridgeEndpoint([onOffLight, bridgedNode, powerSource], { id: 'Light (on/off)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Light (on/off)', 'LON00013', 0xfff1, 'Matterbridge', 'Matterbridge Light on/off')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.lightOnOff = await this.addDevice(this.lightOnOff);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.lightOnOff?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.lightOnOff?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.lightOnOff?.addCommandHandler('on', () => {
      this.lightOnOff?.log.info('Command on called');
    });
    this.lightOnOff?.addCommandHandler('off', () => {
      this.lightOnOff?.log.info('Command off called');
    });

    // *********************** Create a dimmer device ***********************
    this.dimmer = new MatterbridgeEndpoint([dimmableLight, bridgedNode, powerSource], { id: 'Dimmer' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Dimmer', 'DMR00014', 0xfff1, 'Matterbridge', 'Matterbridge Dimmer')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.dimmer = await this.addDevice(this.dimmer);

    // The cluster attributes are set by MatterbridgeOnOffServer and MatterbridgeLevelControlServer
    this.dimmer?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.dimmer?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.dimmer?.addCommandHandler('on', () => {
      this.dimmer?.log.info('Command on called');
    });
    this.dimmer?.addCommandHandler('off', () => {
      this.dimmer?.log.info('Command off called');
    });
    this.dimmer?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.dimmer?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.dimmer?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.dimmer?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });

    // *********************** Create a light device with XY, HS and CT color control ***********************
    this.light = new MatterbridgeEndpoint([extendedColorLight, bridgedNode, powerSource], { id: 'Light (XY, HS, CT)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Light (XY, HS, CT)', 'LXC00015', 0xfff1, 'Matterbridge', 'Matterbridge Light')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createDefaultColorControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.light = await this.addDevice(this.light);

    // The cluster attributes are set by MatterbridgeOnOffServer, MatterbridgeLevelControlServer and MatterbridgeColorControlServer
    this.light?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.light?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.light?.addCommandHandler('on', () => {
      this.light?.log.info('Command on called');
    });
    this.light?.addCommandHandler('off', () => {
      this.light?.log.info('Command off called');
    });
    this.light?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.light?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.light?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.light?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });
    this.light?.addCommandHandler('moveToColor', ({ request: { colorX, colorY } }) => {
      this.light?.log.debug(`Command moveToColor called request: X ${colorX / 65536} Y ${colorY / 65536}`);
    });
    this.light?.addCommandHandler('moveToHueAndSaturation', ({ request: { hue, saturation } }) => {
      this.light?.log.debug(`Command moveToHueAndSaturation called request: hue ${hue} saturation ${saturation}`);
    });
    this.light?.addCommandHandler('moveToHue', ({ request: { hue } }) => {
      this.light?.log.debug(`Command moveToHue called request: hue ${hue}`);
    });
    this.light?.addCommandHandler('moveToSaturation', ({ request: { saturation } }) => {
      this.light?.log.debug(`Command moveToSaturation called request: saturation ${saturation}}`);
    });
    this.light?.addCommandHandler('moveToColorTemperature', ({ request: { colorTemperatureMireds } }) => {
      this.light?.log.debug(`Command moveToColorTemperature called request: ${colorTemperatureMireds}`);
    });

    // *********************** Create a light device with HS and CT color control ***********************
    this.lightHS = new MatterbridgeEndpoint([colorTemperatureLight, bridgedNode, powerSource], { id: 'Light (HS, CT)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Light (HS, CT)', 'LHC00016', 0xfff1, 'Matterbridge', 'Matterbridge Light')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createHsColorControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.lightHS = await this.addDevice(this.lightHS);

    // The cluster attributes are set by MatterbridgeOnOffServer, MatterbridgeLevelControlServer and MatterbridgeColorControlServer
    this.lightHS?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.lightHS?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.lightHS?.addCommandHandler('on', () => {
      this.lightHS?.log.info('Command on called');
    });
    this.lightHS?.addCommandHandler('off', () => {
      this.lightHS?.log.info('Command off called');
    });
    this.lightHS?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.lightHS?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.lightHS?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.lightHS?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });
    this.lightHS?.addCommandHandler('moveToHueAndSaturation', ({ request: { hue, saturation } }) => {
      this.lightHS?.log.debug(`Command moveToHueAndSaturation called request: hue ${hue} saturation ${saturation}}`);
    });
    this.lightHS?.addCommandHandler('moveToHue', ({ request: { hue } }) => {
      this.lightHS?.log.debug(`Command moveToHue called request: hue ${hue}`);
    });
    this.lightHS?.addCommandHandler('moveToSaturation', ({ request: { saturation } }) => {
      this.lightHS?.log.debug(`Command moveToSaturation called request: saturation ${saturation}`);
    });
    this.lightHS?.addCommandHandler('moveToColorTemperature', ({ request: { colorTemperatureMireds } }) => {
      this.lightHS?.log.debug(`Command moveToColorTemperature called request: ${colorTemperatureMireds}`);
    });

    // *********************** Create a light device with XY and CT color control ***********************
    this.lightXY = new MatterbridgeEndpoint([extendedColorLight, bridgedNode, powerSource], { id: 'Light (XY, CT)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Light (XY, CT)', 'LXT00017', 0xfff1, 'Matterbridge', 'Matterbridge Light')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createXyColorControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.lightXY = await this.addDevice(this.lightXY);

    // The cluster attributes are set by MatterbridgeOnOffServer, MatterbridgeLevelControlServer and MatterbridgeColorControlServer
    this.lightXY?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.lightXY?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.lightXY?.addCommandHandler('on', () => {
      this.lightXY?.log.info('Command on called');
    });
    this.lightXY?.addCommandHandler('off', () => {
      this.lightXY?.log.info('Command off called');
    });
    this.lightXY?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.lightXY?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.lightXY?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.lightXY?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });
    this.lightXY?.addCommandHandler('moveToColor', ({ request: { colorX, colorY } }) => {
      this.lightXY?.log.debug(`Command moveToColor called request: X ${colorX / 65536} Y ${colorY / 65536}`);
    });
    this.lightXY?.addCommandHandler('moveToColorTemperature', ({ request: { colorTemperatureMireds } }) => {
      this.lightXY?.log.debug(`Command moveToColorTemperature called request: ${colorTemperatureMireds}`);
    });

    // *********************** Create a light device with CT color control ***********************
    this.lightCT = new MatterbridgeEndpoint([colorTemperatureLight, bridgedNode, powerSource], { id: 'Light (CT)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Light (CT)', 'LCT00018', 0xfff1, 'Matterbridge', 'Matterbridge Light')
      .createDefaultOnOffClusterServer()
      .createDefaultLevelControlClusterServer()
      .createCtColorControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.lightCT = await this.addDevice(this.lightCT);

    // The cluster attributes are set by MatterbridgeOnOffServer, MatterbridgeLevelControlServer and MatterbridgeColorControlServer
    this.lightCT?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.lightCT?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.lightCT?.addCommandHandler('on', () => {
      this.lightCT?.log.info('Command on called');
    });
    this.lightCT?.addCommandHandler('off', () => {
      this.lightCT?.log.info('Command off called');
    });
    this.lightCT?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.lightCT?.log.debug(`Command moveToLevel called request: ${level}`);
    });
    this.lightCT?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.lightCT?.log.debug(`Command moveToLevelWithOnOff called request: ${level}`);
    });
    this.lightCT?.addCommandHandler('moveToColorTemperature', ({ request: { colorTemperatureMireds } }) => {
      this.lightCT?.log.debug(`Command moveToColorTemperature called request: ${colorTemperatureMireds}`);
    });

    // *********************** Create an outlet device ***********************
    this.outlet = new MatterbridgeEndpoint([onOffPlugInUnit, bridgedNode, powerSource], { id: 'Outlet' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Outlet', 'OUT00019', 0xfff1, 'Matterbridge', 'Matterbridge Outlet')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.outlet = await this.addDevice(this.outlet);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.outlet?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.outlet?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.outlet?.addCommandHandler('on', () => {
      this.outlet?.log.info('Command on called');
    });
    this.outlet?.addCommandHandler('off', () => {
      this.outlet?.log.info('Command off called');
    });

    // *********************** Create an outlet device with energy measurements ***********************
    this.outletEnergy = new MatterbridgeEndpoint([onOffPlugInUnit, electricalSensor, bridgedNode, powerSource], { id: 'OutletEnergy' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultElectricalEnergyMeasurementClusterServer(0, 0)
      .createDefaultElectricalPowerMeasurementClusterServer(220_000, 0, 0, 50_000)
      .createDefaultBridgedDeviceBasicInformationClusterServer('OutletEnergy', 'OEN00019', 0xfff1, 'Matterbridge', 'Matterbridge Outlet With Energy')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.outletEnergy = await this.addDevice(this.outletEnergy);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.outletEnergy?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.outletEnergy?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.outletEnergy?.addCommandHandler('on', () => {
      this.outletEnergy?.log.info('Command on called');
    });
    this.outletEnergy?.addCommandHandler('off', () => {
      this.outletEnergy?.log.info('Command off called');
    });

    // *********************** Create an outlet device with apparent energy measurements ***********************
    this.outletEnergyApparent = new MatterbridgeEndpoint([onOffPlugInUnit, electricalSensor, bridgedNode, powerSource], { id: 'OutletEnergyApparent' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultElectricalEnergyMeasurementClusterServer(0, 0)
      .createApparentElectricalPowerMeasurementClusterServer(220_000, 0, 0, 50_000)
      .createDefaultBridgedDeviceBasicInformationClusterServer('OutletEnergyApparent', 'OEA00019', 0xfff1, 'Matterbridge', 'Matterbridge Outlet With Apparent Energy')
      .createDefaultOnOffClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.outletEnergyApparent = await this.addDevice(this.outletEnergyApparent);

    // The cluster attributes are set by MatterbridgeOnOffServer
    this.outletEnergyApparent?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.outletEnergyApparent?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.outletEnergyApparent?.addCommandHandler('on', () => {
      this.outletEnergyApparent?.log.info('Command on called');
    });
    this.outletEnergyApparent?.addCommandHandler('off', () => {
      this.outletEnergyApparent?.log.info('Command off called');
    });

    // *********************** Create an smart outlet device with 4 sockets ***********************
    this.smartOutlet = new MatterbridgeEndpoint([electricalSensor, bridgedNode, powerSource], { id: 'SmartOutlet' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Smart outlet', 'SOU00063', 0xfff1, 'Matterbridge', 'Matterbridge Smart Outlet')
      .createDefaultPowerSourceWiredClusterServer()
      .createDefaultElectricalEnergyMeasurementClusterServer(0, 0)
      .createDefaultElectricalPowerMeasurementClusterServer(220_000, 0, 0, 50_000)
      .addRequiredClusterServers();
    fireAndForget(this.smartOutlet.addFixedLabel('composed', 'Compound device'), this.log, `Failed to add fixed label`);

    this.smartOutlet
      .addChildDeviceTypeWithClusterServer('Socket 1', onOffPlugInUnit, [OnOff.id], {
        id: 'Socket1',
        tagList: [getSemtag(CommonNumberTag.One)],
      })
      .addRequiredClusterServers();
    this.smartOutlet
      .addChildDeviceTypeWithClusterServer('Socket 2', onOffPlugInUnit, [OnOff.id], {
        id: 'Socket2',
        tagList: [getSemtag(CommonNumberTag.Two)],
      })
      .addRequiredClusterServers();
    this.smartOutlet
      .addChildDeviceTypeWithClusterServer('Socket 3', onOffPlugInUnit, [OnOff.id], {
        id: 'Socket3',
        tagList: [getSemtag(CommonNumberTag.Three)],
      })
      .addRequiredClusterServers();
    this.smartOutlet
      .addChildDeviceTypeWithClusterServer('Socket 4', onOffPlugInUnit, [OnOff.id], {
        id: 'Socket4',
        tagList: [getSemtag(CommonNumberTag.Four)],
      })
      .addRequiredClusterServers();

    this.smartOutlet = await this.addDevice(this.smartOutlet);

    // *********************** Create a bridged smart outlet device with 4 plugs ***********************
    this.smartBridgedOutlet = new MatterbridgeEndpoint([aggregator, bridgedNode, powerSource], { id: 'BridgedOutlet' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Bridged outlet', 'BOU00064', 0xfff1, 'Matterbridge', 'Matterbridge Bridged Outlet')
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();
    fireAndForget(this.smartBridgedOutlet.addFixedLabel('composed', 'Bridged device'), this.log, `Failed to add fixed label`);
    this.smartBridgedOutlet
      .addChildDeviceTypeWithClusterServer('Plug 1', [onOffPlugInUnit, bridgedNode], [OnOff.id], {
        id: 'Plug1',
        tagList: [getSemtag(CommonNumberTag.One)],
      })
      .createDefaultBridgedDeviceBasicInformationClusterServer('Plug TV', 'BOU00064-1', 0xfff1, 'Matterbridge', 'Matterbridge Bridged Outlet')
      .addRequiredClusterServers();
    this.smartBridgedOutlet
      .addChildDeviceTypeWithClusterServer('Plug 2', [onOffPlugInUnit, bridgedNode], [OnOff.id], {
        id: 'Plug2',
        tagList: [getSemtag(CommonNumberTag.Two)],
      })
      .createDefaultBridgedDeviceBasicInformationClusterServer('Plug Speaker', 'BOU00064-2', 0xfff1, 'Matterbridge', 'Matterbridge Bridged Outlet')
      .addRequiredClusterServers();
    this.smartBridgedOutlet
      .addChildDeviceTypeWithClusterServer('Plug 3', [onOffPlugInUnit, bridgedNode], [OnOff.id], {
        id: 'Plug3',
        tagList: [getSemtag(CommonNumberTag.Three)],
      })
      .createDefaultBridgedDeviceBasicInformationClusterServer('Plug Satellite', 'BOU00064-3', 0xfff1, 'Matterbridge', 'Matterbridge Bridged Outlet')
      .addRequiredClusterServers();
    this.smartBridgedOutlet
      .addChildDeviceTypeWithClusterServer('Plug 4', [onOffPlugInUnit, bridgedNode], [OnOff.id], {
        id: 'Plug4',
        tagList: [getSemtag(CommonNumberTag.Four)],
      })
      .createDefaultBridgedDeviceBasicInformationClusterServer('Plug Netflix', 'BOU00064-4', 0xfff1, 'Matterbridge', 'Matterbridge Bridged Outlet')
      .addRequiredClusterServers();

    this.smartBridgedOutlet = await this.addDevice(this.smartBridgedOutlet);

    // *********************** Create a window covering device ***********************
    // Matter uses 10000 = fully closed   0 = fully opened
    this.coverLift = new MatterbridgeEndpoint([windowCovering, bridgedNode, powerSource], { id: 'CoverLift' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Cover lift', 'COV00020', 0xfff1, 'Matterbridge', 'Matterbridge Cover')
      .createDefaultWindowCoveringClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.coverLift = await this.addDevice(this.coverLift);

    // The cluster attributes are set by MatterbridgeLiftWindowCoveringServer.  The implementation shall handle the movement (i.e. the currentPosition).
    this.coverLift?.addCommandHandler('identify', ({ request: { identifyTime }, attributes }) => {
      attributes.identifyTime = 0;
      attributes.identifyType = Identify.IdentifyType.None;
      this.coverLift?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });

    this.coverLift?.addCommandHandler('stopMotion', ({ attributes }) => {
      this.coverLift?.log.info(`Command stopMotion called`);
      attributes.targetPositionLiftPercent100ths = attributes.currentPositionLiftPercent100ths;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLift?.log.info(`Command stopMotion executed`);
    });

    this.coverLift?.addCommandHandler('downOrClose', ({ attributes }) => {
      this.coverLift?.log.info(`Command downOrClose called`);
      attributes.currentPositionLiftPercent100ths = 10000;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLift?.log.info(`Command downOrClose executed`);
    });

    this.coverLift?.addCommandHandler('upOrOpen', ({ attributes }) => {
      this.coverLift?.log.info(`Command upOrOpen called`);
      attributes.currentPositionLiftPercent100ths = 0;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLift?.log.info(`Command upOrOpen executed`);
    });

    this.coverLift?.addCommandHandler('goToLiftPercentage', ({ request: { liftPercent100thsValue }, attributes }) => {
      this.coverLift?.log.info(`Command goToLiftPercentage called with liftPercent100thsValue:${liftPercent100thsValue}`);
      attributes.currentPositionLiftPercent100ths = liftPercent100thsValue;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLift?.log.info(`Command goToLiftPercentage with ${liftPercent100thsValue} executed`);
    });

    // *********************** Create a tilt window covering device ***********************
    // Matter uses 10000 = fully closed   0 = fully opened
    this.coverLiftTilt = new MatterbridgeEndpoint([windowCovering, bridgedNode, powerSource], { id: 'CoverLiftTilt' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Cover lift and tilt', 'CLT00021', 0xfff1, 'Matterbridge', 'Matterbridge Cover')
      .createDefaultLiftTiltWindowCoveringClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.coverLiftTilt = await this.addDevice(this.coverLiftTilt);

    // The cluster attributes are set by MatterbridgeLiftTiltWindowCoveringServer. The implementation shall handle the movement (i.e. the currentPosition).
    this.coverLiftTilt?.addCommandHandler('identify', ({ request: { identifyTime }, attributes }) => {
      this.coverLiftTilt?.log.info(`Command identify called identifyTime:${identifyTime}`);
      attributes.identifyTime = 0;
      attributes.identifyType = Identify.IdentifyType.None;
    });

    this.coverLiftTilt?.addCommandHandler('stopMotion', ({ attributes }) => {
      this.coverLiftTilt?.log.info(`Command stopMotion called`);
      attributes.targetPositionLiftPercent100ths = attributes.currentPositionLiftPercent100ths;
      attributes.targetPositionTiltPercent100ths = attributes.currentPositionTiltPercent100ths;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLiftTilt?.log.info(`Command stopMotion executed`);
    });

    this.coverLiftTilt?.addCommandHandler('downOrClose', ({ attributes }) => {
      this.coverLiftTilt?.log.info(`Command downOrClose called`);
      attributes.currentPositionLiftPercent100ths = 10000;
      attributes.currentPositionTiltPercent100ths = 10000;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLiftTilt?.log.info(`Command downOrClose executed`);
    });

    this.coverLiftTilt?.addCommandHandler('upOrOpen', ({ attributes }) => {
      this.coverLiftTilt?.log.info(`Command upOrOpen called`);
      attributes.currentPositionLiftPercent100ths = 0;
      attributes.currentPositionTiltPercent100ths = 0;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLiftTilt?.log.info(`Command upOrOpen executed`);
    });

    this.coverLiftTilt?.addCommandHandler('goToLiftPercentage', ({ request: { liftPercent100thsValue }, attributes }) => {
      this.coverLiftTilt?.log.info(`Command goToLiftPercentage called with liftPercent100thsValue:${liftPercent100thsValue}`);
      attributes.currentPositionLiftPercent100ths = liftPercent100thsValue;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLiftTilt?.log.info(`Command goToLiftPercentage with ${liftPercent100thsValue} executed`);
    });

    this.coverLiftTilt?.addCommandHandler('goToTiltPercentage', ({ request: { tiltPercent100thsValue }, attributes }) => {
      this.coverLiftTilt?.log.info(`Command goToTiltPercentage called with tiltPercent100thsValue:${tiltPercent100thsValue}`);
      attributes.currentPositionTiltPercent100ths = tiltPercent100thsValue;
      attributes.operationalStatus = {
        global: WindowCovering.MovementStatus.Stopped,
        lift: WindowCovering.MovementStatus.Stopped,
        tilt: WindowCovering.MovementStatus.Stopped,
      };
      this.coverLiftTilt?.log.info(`Command goToTiltPercentage with ${tiltPercent100thsValue} executed`);
    });

    // *********************** Create a lock device ***********************
    this.lock = new MatterbridgeEndpoint([doorLock, bridgedNode, powerSource], { id: 'Lock' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Lock', 'LOC00022', 0xfff1, 'Matterbridge', 'Matterbridge Lock')
      .createDefaultDoorLockClusterServer()
      .createDefaultPowerSourceRechargeableBatteryClusterServer(30)
      .addRequiredClusterServers();

    this.lock = await this.addDevice(this.lock);

    // The cluster attributes are set by MatterbridgeDoorLockServer
    this.lock?.addCommandHandler('Identify.identify', ({ request: { identifyTime } }) => {
      this.lock?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.lock?.addCommandHandler('DoorLock.lockDoor', () => {
      this.lock?.log.info('Command lockDoor called');
    });
    this.lock?.addCommandHandler('DoorLock.unlockDoor', () => {
      this.lock?.log.info('Command unlockDoor called');
    });
    this.lock?.subscribeAttribute(
      DoorLock.id,
      'operatingMode',
      (value) => {
        this.lock?.log.info(`Subscribe operatingMode called with: ${getEnumDescription(DoorLock.OperatingMode, value)}`);
      },
      this.lock.log,
    );

    // *********************** Create a lock device with User and Pin features ***********************
    this.userPinLock = new MatterbridgeEndpoint([doorLock, bridgedNode, powerSource], { id: 'UserPinLock' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Lock with User and Pin', 'LUP00070', 0xfff1, 'Matterbridge', 'Matterbridge Lock')
      .createUserPinDoorLockClusterServer()
      .createDefaultPowerSourceRechargeableBatteryClusterServer(95)
      .addRequiredClusterServers();

    this.userPinLock = await this.addDevice(this.userPinLock);
    await this.userPinLock?.setAttribute(PowerSource, 'batChargeState', PowerSource.BatChargeState.IsCharging);

    // The cluster attributes are set by MatterbridgeDoorLockServer
    this.userPinLock?.addCommandHandler('Identify.identify', ({ request: { identifyTime } }) => {
      this.userPinLock?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.userPinLock?.addCommandHandler('DoorLock.lockDoor', () => {
      this.userPinLock?.log.info('Command lockDoor called');
    });
    this.userPinLock?.addCommandHandler('DoorLock.unlockDoor', () => {
      this.userPinLock?.log.info('Command unlockDoor called');
    });
    this.userPinLock?.subscribeAttribute(
      DoorLock,
      'operatingMode',
      (value) => {
        this.userPinLock?.log.info(`Subscribe operatingMode called with: ${getEnumDescription(DoorLock.OperatingMode, value)}`);
      },
      this.userPinLock.log,
    );
    this.userPinLock?.subscribeAttribute(
      DoorLock,
      'wrongCodeEntryLimit',
      (value) => {
        this.userPinLock?.log.info(`Subscribe wrongCodeEntryLimit called with: ${value}`);
      },
      this.userPinLock.log,
    );
    this.userPinLock?.subscribeAttribute(
      DoorLock,
      'userCodeTemporaryDisableTime',
      (value) => {
        this.userPinLock?.log.info(`Subscribe userCodeTemporaryDisableTime called with: ${value}`);
      },
      this.userPinLock.log,
    );

    // *********************** Create a lock device with User, Pin and access schedule features, and an expiring user PIN (DoorLock.UserType.ExpiringUser) ***********************
    this.scheduleLock = new MatterbridgeEndpoint([doorLock, bridgedNode, powerSource], { id: 'ScheduleLock' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Lock with Schedules', 'LSC00080', 0xfff1, 'Matterbridge', 'Matterbridge Lock')
      .createUserPinDoorLockClusterServer(DoorLock.LockState.Locked, DoorLock.LockType.DeadBolt, 0, 4, 10, 2, 3, 4, 10)
      .createDefaultPowerSourceRechargeableBatteryClusterServer(95)
      .addRequiredClusterServers();

    this.scheduleLock = await this.addDevice(this.scheduleLock);

    // Matter 1.6.1 § 5.2.6.18.8 and § 5.2.9.36: ExpiringUser users and the ExpiringUserTimeout countdown are enforced by
    // @matter/node's DoorLockServer (matter.js >= 0.18.0), so no plugin-side tracking is needed.
    // The cluster attributes are set by MatterbridgeDoorLockServer
    this.scheduleLock?.addCommandHandler('Identify.identify', ({ request: { identifyTime } }) => {
      this.scheduleLock?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.scheduleLock?.addCommandHandler('DoorLock.lockDoor', () => {
      this.scheduleLock?.log.info('Command lockDoor called');
    });
    this.scheduleLock?.addCommandHandler('DoorLock.unlockDoor', () => {
      this.scheduleLock?.log.info('Command unlockDoor called');
    });
    this.scheduleLock?.addCommandHandler('DoorLock.setWeekDaySchedule', ({ request: { weekDayIndex, userIndex } }) => {
      this.scheduleLock?.log.info(`Command setWeekDaySchedule called for weekDayIndex:${weekDayIndex} userIndex:${userIndex}`);
    });
    this.scheduleLock?.addCommandHandler('DoorLock.setYearDaySchedule', ({ request: { yearDayIndex, userIndex } }) => {
      this.scheduleLock?.log.info(`Command setYearDaySchedule called for yearDayIndex:${yearDayIndex} userIndex:${userIndex}`);
    });
    this.scheduleLock?.addCommandHandler('DoorLock.setHolidaySchedule', ({ request: { holidayIndex } }) => {
      this.scheduleLock?.log.info(`Command setHolidaySchedule called for holidayIndex:${holidayIndex}`);
    });
    this.scheduleLock?.subscribeAttribute(
      DoorLock,
      'operatingMode',
      (value) => {
        this.scheduleLock?.log.info(`Subscribe operatingMode called with: ${getEnumDescription(DoorLock.OperatingMode, value)}`);
      },
      this.scheduleLock.log,
    );
    this.scheduleLock?.subscribeAttribute(
      DoorLock,
      'expiringUserTimeout',
      (value) => {
        this.scheduleLock?.log.info(`Subscribe expiringUserTimeout called with: ${value}`);
      },
      this.scheduleLock.log,
    );

    // *********************** Create a lock device with User, Pin and RFID credential features ***********************
    this.rfidLock = new MatterbridgeEndpoint([doorLock, bridgedNode, powerSource], { id: 'RfidLock' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Lock with RFID', 'LRF00090', 0xfff1, 'Matterbridge', 'Matterbridge Lock')
      .createUserPinDoorLockClusterServer(DoorLock.LockState.Locked, DoorLock.LockType.DeadBolt, 0, 4, 10, undefined, undefined, undefined, undefined, 10)
      .createDefaultPowerSourceRechargeableBatteryClusterServer(95)
      .addRequiredClusterServers();

    this.rfidLock = await this.addDevice(this.rfidLock);

    // Matter 1.6.0 § 5.2.4: numberOfRfidUsersSupported (set above) enables DoorLock.Feature.RfidCredential and its
    // NumberOfRFIDUsersSupported/MinRFIDCodeLength/MaxRFIDCodeLength attributes. SetCredential, GetCredentialStatus
    // and ClearCredential already handle DoorLock.CredentialType.Rfid generically in MatterbridgeDoorLockServer, so
    // this demo needs no RFID-specific command handlers beyond the usual lockDoor/unlockDoor/identify below.
    this.rfidLock?.addCommandHandler('Identify.identify', ({ request: { identifyTime } }) => {
      this.rfidLock?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.rfidLock?.addCommandHandler('DoorLock.lockDoor', () => {
      this.rfidLock?.log.info('Command lockDoor called');
    });
    this.rfidLock?.addCommandHandler('DoorLock.unlockDoor', () => {
      this.rfidLock?.log.info('Command unlockDoor called');
    });
    this.rfidLock?.subscribeAttribute(
      DoorLock,
      'operatingMode',
      (value) => {
        this.rfidLock?.log.info(`Subscribe operatingMode called with: ${getEnumDescription(DoorLock.OperatingMode, value)}`);
      },
      this.rfidLock.log,
    );

    // *********************** Create a thermostat with AutoMode device ***********************
    this.thermoAuto = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (AutoMode)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (Auto)', 'TAU00023', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat')
      .createDefaultThermostatClusterServer(20, 18, 22)
      .createDefaultPowerSourceRechargeableBatteryClusterServer(70, PowerSource.BatChargeLevel.Ok, 4700)
      .addRequiredClusterServers();

    this.thermoAuto
      .addChildDeviceType('Flow', flowSensor)
      .createDefaultFlowMeasurementClusterServer(1 * 10)
      .addRequiredClusterServers();

    this.thermoAuto
      .addChildDeviceType('Temperature', temperatureSensor)
      .createDefaultTemperatureMeasurementClusterServer(21 * 100)
      .addRequiredClusterServers();

    this.thermoAuto
      .addChildDeviceType('Humidity', humiditySensor)
      .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
      .addRequiredClusterServers();

    this.thermoAuto = await this.addDevice(this.thermoAuto);

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoAuto?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoAuto?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoAuto?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoAuto?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoAuto?.addCommandHandler('setpointRaiseLower', ({ request: { mode, amount } }) => {
      const lookupSetpointAdjustMode = ['Heat', 'Cool', 'Both'];
      this.thermoAuto?.log.info(`Command setpointRaiseLower called with mode: ${lookupSetpointAdjustMode[mode]} amount: ${amount / 10}`);
    });
    this.thermoAuto?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (value) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoAuto?.log.info('Subscribe systemMode called with:', lookupSystemMode[value]);
      },
      this.thermoAuto.log,
    );
    this.thermoAuto?.subscribeAttribute(
      Thermostat.id,
      'occupiedHeatingSetpoint',
      (value) => {
        this.thermoAuto?.log.info('Subscribe occupiedHeatingSetpoint called with:', value / 100);
      },
      this.thermoAuto.log,
    );
    this.thermoAuto?.subscribeAttribute(
      Thermostat.id,
      'occupiedCoolingSetpoint',
      (value) => {
        this.thermoAuto?.log.info('Subscribe occupiedCoolingSetpoint called with:', value / 100);
      },
      this.thermoAuto.log,
    );

    // *********************** Create a thermostat with AutoMode and Occupancy device ***********************
    this.thermoAutoOccupancy = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (AutoModeOccupancy)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (AutoOccupancy)', 'TAO00058', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat Presets')
      .createDefaultThermostatClusterServer(20, 18, 22, 1, 0, 35, 15, 50, 10, 30, false, 20.5)
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.thermoAutoOccupancy = await this.addDevice(this.thermoAutoOccupancy);

    this.thermoAutoOccupancy?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (value) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoAutoOccupancy?.log.info('Subscribe systemMode called with:', lookupSystemMode[value]);
      },
      this.thermoAutoOccupancy.log,
    );
    this.thermoAutoOccupancy?.subscribeAttribute(
      Thermostat.id,
      'occupiedHeatingSetpoint',
      (value) => {
        this.thermoAutoOccupancy?.log.info('Subscribe occupiedHeatingSetpoint called with:', value / 100);
      },
      this.thermoAutoOccupancy.log,
    );
    this.thermoAutoOccupancy?.subscribeAttribute(
      Thermostat.id,
      'occupiedCoolingSetpoint',
      (value) => {
        this.thermoAutoOccupancy?.log.info('Subscribe occupiedCoolingSetpoint called with:', value / 100);
      },
      this.thermoAutoOccupancy.log,
    );
    this.thermoAutoOccupancy?.subscribeAttribute(
      Thermostat.id,
      'unoccupiedHeatingSetpoint',
      (value) => {
        this.thermoAutoOccupancy?.log.info('Subscribe unoccupiedHeatingSetpoint called with:', value / 100);
      },
      this.thermoAutoOccupancy.log,
    );
    this.thermoAutoOccupancy?.subscribeAttribute(
      Thermostat.id,
      'unoccupiedCoolingSetpoint',
      (value) => {
        this.thermoAutoOccupancy?.log.info('Subscribe unoccupiedCoolingSetpoint called with:', value / 100);
      },
      this.thermoAutoOccupancy.log,
    );

    // *********************** Create a thermostat with AutoMode and Presets device ***********************
    const presets_List = [
      {
        presetHandle: new Uint8Array([0]),
        presetScenario: Thermostat.PresetScenario.Occupied,
        name: 'Home',
        coolingSetpoint: 2300,
        heatingSetpoint: 2200,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([1]),
        presetScenario: Thermostat.PresetScenario.Unoccupied,
        name: 'Away',
        coolingSetpoint: 2600,
        heatingSetpoint: 1800,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([2]),
        presetScenario: Thermostat.PresetScenario.Sleep,
        name: 'Sleep',
        coolingSetpoint: 2100,
        heatingSetpoint: 1800,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([3]),
        presetScenario: Thermostat.PresetScenario.Wake,
        name: 'Wake',
        coolingSetpoint: 2400,
        heatingSetpoint: 1900,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([4]),
        presetScenario: Thermostat.PresetScenario.Vacation,
        name: 'Vacation',
        coolingSetpoint: 2700,
        heatingSetpoint: 1600,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([5]),
        presetScenario: Thermostat.PresetScenario.GoingToSleep,
        name: 'GoingToSleep',
        coolingSetpoint: 2200,
        heatingSetpoint: 1850,
        builtIn: true,
      },
    ];

    const presetTypeDefinitions = [
      {
        presetScenario: Thermostat.PresetScenario.Occupied,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.Occupied).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
      {
        presetScenario: Thermostat.PresetScenario.Unoccupied,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.Unoccupied).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
      {
        presetScenario: Thermostat.PresetScenario.Sleep,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.Sleep).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
      {
        presetScenario: Thermostat.PresetScenario.Wake,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.Wake).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
      {
        presetScenario: Thermostat.PresetScenario.Vacation,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.Vacation).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
      {
        presetScenario: Thermostat.PresetScenario.GoingToSleep,
        numberOfPresets: presets_List.filter((p) => p.presetScenario === Thermostat.PresetScenario.GoingToSleep).length,
        presetTypeFeatures: {
          automatic: false,
          supportsNames: true,
        },
      },
    ];

    this.thermoAutoPresets = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (AutoModePresets)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (AutoModePresets)', 'TAP00058', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat With Presets')
      .createDefaultPresetsThermostatClusterServer(20, 18, 22, 1, 0, 35, 15, 50, 10, 30, false, 20.5, undefined, presets_List, presetTypeDefinitions)
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    /* v8 ignore next */
    if (this.thermoAutoPresets) {
      this.thermoAutoPresets
        .addChildDeviceType('Temperature', temperatureSensor)
        .createDefaultTemperatureMeasurementClusterServer(21 * 100)
        .addRequiredClusterServers();

      this.thermoAutoPresets
        .addChildDeviceType('Humidity', humiditySensor)
        .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
        .addRequiredClusterServers();

      this.thermoAutoPresets = await this.addDevice(this.thermoAutoPresets);
    }

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoAutoPresets?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoAutoPresets?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoAutoPresets?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoAutoPresets?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoAutoPresets?.addCommandHandler('setpointRaiseLower', ({ request: { mode, amount } }) => {
      const lookupSetpointAdjustMode = ['Heat', 'Cool', 'Both'];
      this.thermoAutoPresets?.log.info(`Command setpointRaiseLower called with mode: ${lookupSetpointAdjustMode[mode]} amount: ${amount / 10}`);
    });
    // Mirror the Matter SetActivePresetRequest command into the activePresetHandle attribute and update setpoints
    this.thermoAutoPresets?.addCommandHandler('setActivePresetRequest', ({ request: { presetHandle } }) => {
      this.thermoAutoPresets?.log.info(
        `Command setActivePresetRequest called with presetHandle: ${presetHandle ? `0x${Buffer.from(presetHandle).toString('hex')}` : /* v8 ignore next - defensive */ 'null'}`,
      );
    });
    this.thermoAutoPresets?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (newValue, oldValue) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoAutoPresets?.log.info(`Subscribe systemMode called with: ${lookupSystemMode[newValue]} (old value: ${lookupSystemMode[oldValue]})`);
      },
      this.thermoAutoPresets.log,
    );
    this.thermoAutoPresets?.subscribeAttribute(
      Thermostat.id,
      'occupiedHeatingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoPresets?.log.info(`Subscribe occupiedHeatingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoPresets.log,
    );
    this.thermoAutoPresets?.subscribeAttribute(
      Thermostat.id,
      'occupiedCoolingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoPresets?.log.info(`Subscribe occupiedCoolingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoPresets.log,
    );
    this.thermoAutoPresets?.subscribeAttribute(
      Thermostat.id,
      'activePresetHandle',
      (newValue, oldValue) => {
        this.thermoAutoPresets?.log.info(
          `Subscribe activePresetHandle called with: ${newValue ? `0x${Buffer.from(newValue).toString('hex')}` : 'null'} (old value: ${oldValue ? `0x${Buffer.from(oldValue).toString('hex')}` : 'null'})`,
        );
      },
      this.thermoAutoPresets.log,
    );
    this.thermoAutoPresets?.subscribeAttribute(
      Thermostat.id,
      'presets',
      (newValue, oldValue) => {
        this.thermoAutoPresets?.log.info(`Subscribe presets called with: ${debugStringify(newValue)} (old value: ${debugStringify(oldValue)})`);
      },
      this.thermoAutoPresets.log,
    );

    // *********************** Create a thermostat with AutoMode and ThermostatSuggestions device ***********************
    const presets_ListSuggestions: Thermostat.Preset[] = [
      {
        presetHandle: new Uint8Array([0]),
        presetScenario: Thermostat.PresetScenario.Occupied,
        name: 'Comfort',
        coolingSetpoint: 2400,
        heatingSetpoint: 2100,
        builtIn: true,
      },
      {
        presetHandle: new Uint8Array([1]),
        presetScenario: Thermostat.PresetScenario.Unoccupied,
        name: 'Eco',
        coolingSetpoint: 2700,
        heatingSetpoint: 1800,
        builtIn: true,
      },
    ];

    const thermostatSuggestions_List: Thermostat.ThermostatSuggestion[] = [
      {
        uniqueId: 0,
        presetHandle: new Uint8Array([1]),
        effectiveTime: Math.floor(Date.now() / 1000),
        expirationTime: Math.floor(Date.now() / 1000) + 60 * 60,
      },
    ];

    this.thermoAutoSuggestions = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (AutoModeSuggestions)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (AutoModeSuggestions)', 'TSU00060', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat With Suggestions')
      .createDefaultThermostatSuggestionsClusterServer(
        20,
        18,
        22,
        1,
        0,
        35,
        15,
        50,
        undefined,
        undefined,
        undefined,
        undefined,
        null,
        presets_ListSuggestions,
        undefined,
        thermostatSuggestions_List,
      )
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    /* v8 ignore next */
    if (this.thermoAutoSuggestions) {
      this.thermoAutoSuggestions
        .addChildDeviceType('Temperature', temperatureSensor)
        .createDefaultTemperatureMeasurementClusterServer(21 * 100)
        .addRequiredClusterServers();

      this.thermoAutoSuggestions
        .addChildDeviceType('Humidity', humiditySensor)
        .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
        .addRequiredClusterServers();

      this.thermoAutoSuggestions = await this.addDevice(this.thermoAutoSuggestions);
    }

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoAutoSuggestions?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoAutoSuggestions?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoAutoSuggestions?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoAutoSuggestions?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoAutoSuggestions?.addCommandHandler('setpointRaiseLower', ({ request: { mode, amount } }) => {
      const lookupSetpointAdjustMode = ['Heat', 'Cool', 'Both'];
      this.thermoAutoSuggestions?.log.info(`Command setpointRaiseLower called with mode: ${lookupSetpointAdjustMode[mode]} amount: ${amount / 10}`);
    });
    // Mirror the Matter AddThermostatSuggestion command
    this.thermoAutoSuggestions?.addCommandHandler('addThermostatSuggestion', ({ request: { presetHandle, effectiveTime, expirationInMinutes } }) => {
      this.thermoAutoSuggestions?.log.info(
        `Command addThermostatSuggestion called with presetHandle: 0x${Buffer.from(presetHandle).toString('hex')} effectiveTime: ${effectiveTime ?? 'now'} expirationInMinutes: ${expirationInMinutes}`,
      );
    });
    // Mirror the Matter RemoveThermostatSuggestion command
    this.thermoAutoSuggestions?.addCommandHandler('removeThermostatSuggestion', ({ request: { uniqueId } }) => {
      this.thermoAutoSuggestions?.log.info(`Command removeThermostatSuggestion called with uniqueId: ${uniqueId}`);
    });
    this.thermoAutoSuggestions?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (newValue, oldValue) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoAutoSuggestions?.log.info(`Subscribe systemMode called with: ${lookupSystemMode[newValue]} (old value: ${lookupSystemMode[oldValue]})`);
      },
      this.thermoAutoSuggestions.log,
    );
    this.thermoAutoSuggestions?.subscribeAttribute(
      Thermostat.id,
      'occupiedHeatingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoSuggestions?.log.info(`Subscribe occupiedHeatingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoSuggestions.log,
    );
    this.thermoAutoSuggestions?.subscribeAttribute(
      Thermostat.id,
      'occupiedCoolingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoSuggestions?.log.info(`Subscribe occupiedCoolingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoSuggestions.log,
    );
    this.thermoAutoSuggestions?.subscribeAttribute(
      Thermostat.id,
      'thermostatSuggestions',
      (newValue, oldValue) => {
        this.thermoAutoSuggestions?.log.info(`Subscribe thermostatSuggestions called with: ${debugStringify(newValue)} (old value: ${debugStringify(oldValue)})`);
      },
      this.thermoAutoSuggestions.log,
    );
    this.thermoAutoSuggestions?.subscribeAttribute(
      Thermostat.id,
      'currentThermostatSuggestion',
      (newValue, oldValue) => {
        this.thermoAutoSuggestions?.log.info(`Subscribe currentThermostatSuggestion called with: ${debugStringify(newValue)} (old value: ${debugStringify(oldValue)})`);
      },
      this.thermoAutoSuggestions.log,
    );

    // *********************** Create a thermostat with AutoMode and Schedules device ***********************
    const schedules_List: Thermostat.Schedule[] = [
      {
        scheduleHandle: new Uint8Array([0]),
        systemMode: Thermostat.SystemMode.Auto,
        name: 'Weekdays',
        transitions: [
          { dayOfWeek: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }, transitionTime: 360, heatingSetpoint: 2000, coolingSetpoint: 2400 },
          { dayOfWeek: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }, transitionTime: 750, heatingSetpoint: 1900, coolingSetpoint: 2500 },
          { dayOfWeek: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }, transitionTime: 810, heatingSetpoint: 2000, coolingSetpoint: 2400 },
          { dayOfWeek: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }, transitionTime: 1320, heatingSetpoint: 1800, coolingSetpoint: 2600 },
        ],
        builtIn: true,
      },
      {
        scheduleHandle: new Uint8Array([1]),
        systemMode: Thermostat.SystemMode.Auto,
        name: 'Weekend',
        transitions: [
          { dayOfWeek: { saturday: true, sunday: true }, transitionTime: 480, heatingSetpoint: 2100, coolingSetpoint: 2300 },
          { dayOfWeek: { saturday: true, sunday: true }, transitionTime: 1380, heatingSetpoint: 1900, coolingSetpoint: 2500 },
        ],
        builtIn: true,
      },
    ];

    const scheduleTypeDefinitions: Thermostat.ScheduleType[] = [
      {
        systemMode: Thermostat.SystemMode.Auto,
        numberOfSchedules: 10,
        scheduleTypeFeatures: { supportsSetpoints: true, supportsNames: true },
      },
    ];

    this.thermoAutoSchedules = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (AutoModeSchedules)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (AutoModeSchedules)', 'TAS00059', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat With Schedules')
      .createDefaultSchedulesThermostatClusterServer(
        20,
        18,
        22,
        1,
        0,
        35,
        15,
        50,
        undefined,
        undefined,
        undefined,
        undefined,
        null,
        schedules_List,
        scheduleTypeDefinitions,
        10,
        null,
      )
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    /* v8 ignore next */
    if (this.thermoAutoSchedules) {
      this.thermoAutoSchedules
        .addChildDeviceType('Temperature', temperatureSensor)
        .createDefaultTemperatureMeasurementClusterServer(21 * 100)
        .addRequiredClusterServers();

      this.thermoAutoSchedules
        .addChildDeviceType('Humidity', humiditySensor)
        .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
        .addRequiredClusterServers();

      this.thermoAutoSchedules = await this.addDevice(this.thermoAutoSchedules);
    }

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoAutoSchedules?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoAutoSchedules?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoAutoSchedules?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoAutoSchedules?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoAutoSchedules?.addCommandHandler('setpointRaiseLower', ({ request: { mode, amount } }) => {
      const lookupSetpointAdjustMode = ['Heat', 'Cool', 'Both'];
      this.thermoAutoSchedules?.log.info(`Command setpointRaiseLower called with mode: ${lookupSetpointAdjustMode[mode]} amount: ${amount / 10}`);
    });
    // Mirror the Matter SetActiveScheduleRequest command into the activeScheduleHandle attribute
    this.thermoAutoSchedules?.addCommandHandler('setActiveScheduleRequest', ({ request: { scheduleHandle } }) => {
      this.thermoAutoSchedules?.log.info(
        `Command setActiveScheduleRequest called with scheduleHandle: ${scheduleHandle ? `0x${Buffer.from(scheduleHandle).toString('hex')}` : /* v8 ignore next - defensive */ 'null'}`,
      );
    });
    this.thermoAutoSchedules?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (newValue, oldValue) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoAutoSchedules?.log.info(`Subscribe systemMode called with: ${lookupSystemMode[newValue]} (old value: ${lookupSystemMode[oldValue]})`);
      },
      this.thermoAutoSchedules.log,
    );
    this.thermoAutoSchedules?.subscribeAttribute(
      Thermostat,
      'occupiedHeatingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoSchedules?.log.info(`Subscribe occupiedHeatingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoSchedules.log,
    );
    this.thermoAutoSchedules?.subscribeAttribute(
      Thermostat,
      'occupiedCoolingSetpoint',
      (newValue, oldValue) => {
        this.thermoAutoSchedules?.log.info(`Subscribe occupiedCoolingSetpoint called with: ${newValue / 100} (old value: ${oldValue / 100})`);
      },
      this.thermoAutoSchedules.log,
    );
    this.thermoAutoSchedules?.subscribeAttribute(
      Thermostat,
      'activeScheduleHandle',
      (newValue, oldValue) => {
        this.thermoAutoSchedules?.log.info(
          `Subscribe activeScheduleHandle called with: ${newValue ? `0x${Buffer.from(newValue).toString('hex')}` : /* v8 ignore next - defensive */ 'null'} (old value: ${oldValue ? `0x${Buffer.from(oldValue).toString('hex')}` : /* v8 ignore next - defensive */ 'null'})`,
        );
      },
      this.thermoAutoSchedules.log,
    );
    this.thermoAutoSchedules?.subscribeAttribute(
      Thermostat,
      'schedules',
      (newValue, oldValue) => {
        this.thermoAutoSchedules?.log.info(`Subscribe schedules called with: ${debugStringify(newValue)} (old value: ${debugStringify(oldValue)})`);
      },
      this.thermoAutoSchedules.log,
    );

    // *********************** Create a thermostat with Heat device ***********************
    this.thermoHeat = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (Heat)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (Heat)', 'THE00024', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat')
      .createDefaultHeatingThermostatClusterServer(20, 18, 5, 35)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(70, PowerSource.BatChargeLevel.Ok, 6010, 'AA 1.5V', 4)
      .addRequiredClusterServers();

    this.thermoHeat
      .addChildDeviceType('TemperatureIN', [temperatureSensor], {
        tagList: [
          { mfgCode: null, namespaceId: CommonLocationTag.Indoor.namespaceId, tag: CommonLocationTag.Indoor.tag, label: null },
          { mfgCode: null, namespaceId: CommonNumberTag.One.namespaceId, tag: CommonNumberTag.One.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultTemperatureMeasurementClusterServer(21 * 100);

    this.thermoHeat
      .addChildDeviceType('TemperatureOUT', [temperatureSensor], {
        tagList: [
          { mfgCode: null, namespaceId: CommonLocationTag.Outdoor.namespaceId, tag: CommonLocationTag.Outdoor.tag, label: null },
          { mfgCode: null, namespaceId: CommonNumberTag.Two.namespaceId, tag: CommonNumberTag.Two.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultTemperatureMeasurementClusterServer(15 * 100);

    this.thermoHeat = await this.addDevice(this.thermoHeat);

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoHeat?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoHeat?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoHeat?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoHeat?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoHeat?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (value) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoHeat?.log.info('Subscribe systemMode called with:', lookupSystemMode[value]);
      },
      this.thermoHeat.log,
    );
    this.thermoHeat?.subscribeAttribute(
      Thermostat,
      'occupiedHeatingSetpoint',
      (value) => {
        this.thermoHeat?.log.info('Subscribe occupiedHeatingSetpoint called with:', value / 100);
      },
      this.thermoHeat.log,
    );

    // *********************** Create a thermostat with Cool device ***********************
    this.thermoCool = new MatterbridgeEndpoint([thermostat, bridgedNode, powerSource], { id: 'Thermostat (Cool)' }, this.config.debug)
      .createDefaultIdentifyClusterServer()
      .createDefaultBridgedDeviceBasicInformationClusterServer('Thermostat (Cool)', 'TCO00025', 0xfff1, 'Matterbridge', 'Matterbridge Thermostat')
      .createDefaultCoolingThermostatClusterServer(20, 18, 5, 35)
      .createDefaultPowerSourceReplaceableBatteryClusterServer(40, PowerSource.BatChargeLevel.Ok, 5080, 'AA 1.5V', 4)
      .addRequiredClusterServers();

    this.thermoCool = await this.addDevice(this.thermoCool);

    // The cluster attributes are set by MatterbridgeThermostatServer
    this.thermoCool?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.thermoCool?.log.info(`Command identify called identifyTime ${identifyTime}`);
    });
    this.thermoCool?.addCommandHandler('triggerEffect', ({ request: { effectIdentifier, effectVariant } }) => {
      this.thermoCool?.log.info(`Command identify called effectIdentifier ${effectIdentifier} effectVariant ${effectVariant}`);
    });
    this.thermoCool?.subscribeAttribute(
      Thermostat,
      'systemMode',
      (value) => {
        const lookupSystemMode = ['Off', 'Auto', '', 'Cool', 'Heat', 'EmergencyHeat', 'Precooling', 'FanOnly', 'Dry', 'Sleep'];
        this.thermoCool?.log.info('Subscribe systemMode called with:', lookupSystemMode[value]);
      },
      this.thermoCool.log,
    );
    this.thermoCool?.subscribeAttribute(
      Thermostat,
      'occupiedCoolingSetpoint',
      (value) => {
        this.thermoCool?.log.info('Subscribe occupiedCoolingSetpoint called with:', value / 100);
      },
      this.thermoCool.log,
    );

    // *********************** Create a airPurifier device ***********************
    this.airPurifier = new MatterbridgeEndpoint([airPurifier, bridgedNode, powerSource], { id: 'Air purifier' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Air purifier', 'AIR00026', 0xfff1, 'Matterbridge', 'Matterbridge Air purifier')
      .createDefaultIdentifyClusterServer()
      .createDefaultFanControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .createDefaultActivatedCarbonFilterMonitoringClusterServer()
      .createDefaultHepaFilterMonitoringClusterServer()
      .addRequiredClusterServers();
    fireAndForget(this.airPurifier.addFixedLabel('composed', 'Compound device'), this.log, `Failed to add fixed label`);
    this.airPurifier.addChildDeviceType('AirQuality', airQualitySensor).createDefaultAirQualityClusterServer(AirQuality.AirQualityEnum.Good).addRequiredClusterServers();
    this.airPurifier
      .addChildDeviceType('Temperature', temperatureSensor)
      .createDefaultTemperatureMeasurementClusterServer(20 * 100)
      .addRequiredClusterServers();
    this.airPurifier
      .addChildDeviceType('Humidity', humiditySensor)
      .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
      .addRequiredClusterServers();

    this.airPurifier = await this.addDevice(this.airPurifier);

    this.airPurifier?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.airPurifier?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    // Apple sends Off, High and Auto
    this.airPurifier?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.airPurifier?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.airPurifier.log,
    );
    this.airPurifier?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.airPurifier?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          // v8 ignore else -- defensive check for newValue
          if (newValue === null || isValidNumber(newValue, 0, 100)) await this.airPurifier?.setAttribute(FanControl, 'percentCurrent', newValue ?? 50, this.airPurifier?.log);
        })(),
      this.airPurifier.log,
    );

    // *********************** Create a pump device ***********************
    this.pump = new MatterbridgeEndpoint([pump, bridgedNode, powerSource], { id: 'Pump' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Pump', 'PUM00028', 0xfff1, 'Matterbridge', 'Matterbridge Pump')
      .createDefaultIdentifyClusterServer()
      .createOnOffClusterServer()
      .createLevelControlClusterServer()
      .createDefaultPumpConfigurationAndControlClusterServer()
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.pump = await this.addDevice(this.pump);

    this.pump?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.pump?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    this.pump?.addCommandHandler('on', () => {
      this.pump?.log.info('Command on called');
    });
    this.pump?.addCommandHandler('off', () => {
      this.pump?.log.info('Command off called');
    });
    this.pump?.addCommandHandler('moveToLevel', ({ request: { level } }) => {
      this.pump?.log.info(`Command moveToLevel called request: ${level}`);
    });
    this.pump?.addCommandHandler('moveToLevelWithOnOff', ({ request: { level } }) => {
      this.pump?.log.info(`Command moveToLevelWithOnOff called request: ${level}`);
    });

    // *********************** Create a waterValve device ***********************
    this.valve = new MatterbridgeEndpoint([waterValve, bridgedNode, powerSource], { id: 'Water valve' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Water valve', 'WAV00029', 0xfff1, 'Matterbridge', 'Matterbridge Water valve')
      .createDefaultIdentifyClusterServer()
      .createDefaultValveConfigurationAndControlClusterServer(undefined, undefined, 2000, true)
      .createDefaultPowerSourceWiredClusterServer()
      .addRequiredClusterServers();

    this.valve = await this.addDevice(this.valve);

    this.valve?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.valve?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });

    // *********************** Create a default off low medium high auto fan device with Auto and Step features ***********************
    this.fanDefault = new MatterbridgeEndpoint([fan, bridgedNode, powerSource], { id: 'Fan off low medium high auto' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Fan', 'FAN00030', 0xfff1, 'Matterbridge', 'Matterbridge Fan')
      .createDefaultPowerSourceWiredClusterServer()
      .createDefaultFanControlClusterServer()
      .addRequiredClusterServers();

    this.fanDefault = await this.addDevice(this.fanDefault);

    this.fanDefault?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.fanDefault?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.fanDefault.log,
    );
    this.fanDefault?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.fanDefault?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          // v8 ignore else -- defensive check for newValue
          if (newValue === null || isValidNumber(newValue, 0, 100)) await this.fanDefault?.setAttribute(FanControl, 'percentCurrent', newValue ?? 50, this.fanDefault?.log);
        })(),
      this.fanDefault.log,
    );

    // *********************** Create a off low medium high fan device with no features ***********************
    this.fanBase = new MatterbridgeEndpoint([fan, bridgedNode, powerSource], { id: 'Fan off low medium high' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Fan base', 'FBA00031', 0xfff1, 'Matterbridge', 'Matterbridge Fan')
      .createDefaultPowerSourceWiredClusterServer()
      .createBaseFanControlClusterServer()
      .addRequiredClusterServers();

    this.fanBase = await this.addDevice(this.fanBase);

    this.fanBase?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.fanBase?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.fanBase.log,
    );
    this.fanBase?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.fanBase?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          if (isValidNumber(newValue, 0, 100)) await this.fanBase?.setAttribute(FanControl, 'percentCurrent', newValue, this.fanBase?.log);
        })(),
      this.fanBase.log,
    );

    // *********************** Create a off high fan device with no features ***********************
    this.fanOnHigh = new MatterbridgeEndpoint([fan, bridgedNode, powerSource], { id: 'Fan off high' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Fan off high', 'FOH00032', 0xfff1, 'Matterbridge', 'Matterbridge Fan')
      .createDefaultPowerSourceWiredClusterServer()
      .createOnOffFanControlClusterServer()
      .addRequiredClusterServers();

    this.fanOnHigh = await this.addDevice(this.fanOnHigh);

    this.fanOnHigh?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.fanOnHigh?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.fanOnHigh.log,
    );
    this.fanOnHigh?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.fanOnHigh?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          if (isValidNumber(newValue, 0, 100)) {
            await this.fanOnHigh?.setAttribute(FanControl, 'percentCurrent', newValue > 0 ? 100 : 0, this.fanOnHigh?.log);
            await this.fanOnHigh?.setAttribute(FanControl, 'percentSetting', newValue > 0 ? 100 : 0, this.fanOnHigh?.log);
            await this.fanOnHigh?.setAttribute(FanControl, 'fanMode', newValue === 0 ? FanControl.FanMode.Off : FanControl.FanMode.High, this.fanOnHigh?.log);
          }
        })(),
      this.fanOnHigh.log,
    );

    // ******************** Create a Off Low Med High Auto fan device with features MultiSpeed, Auto, Step, Rocking, Wind, AirflowDirection ********************
    this.fanComplete = new MatterbridgeEndpoint([fan, bridgedNode, powerSource], { id: 'Fan complete' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Fan complete', 'FCO00033', 0xfff1, 'Matterbridge', 'Matterbridge Fan')
      .createDefaultPowerSourceWiredClusterServer()
      .createCompleteFanControlClusterServer()
      .addRequiredClusterServers();

    this.fanComplete = await this.addDevice(this.fanComplete);

    this.fanComplete?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.fanComplete?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.fanComplete?.log,
    );
    this.fanComplete?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.fanComplete?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          // v8 ignore else -- defensive check for newValue
          if (newValue === null || isValidNumber(newValue, 0, 100)) await this.fanComplete?.setAttribute(FanControl, 'percentCurrent', newValue ?? 50, this.fanComplete?.log);
        })(),
      this.fanComplete?.log,
    );
    this.fanComplete?.subscribeAttribute(
      FanControl,
      'rockSetting',
      (newValue, oldValue, context) => {
        this.fanComplete?.log.info(
          `Rock setting changed from ${debugStringify(oldValue)} to ${debugStringify(newValue)} context: ${context.fabric === undefined ? /* v8 ignore next - defensive */ 'offline' : 'online'}`,
        );
      },
      this.fanComplete?.log,
    );
    this.fanComplete?.subscribeAttribute(
      FanControl,
      'windSetting',
      (newValue, oldValue, context) => {
        this.fanComplete?.log.info(
          `Wind setting changed from ${debugStringify(oldValue)} to ${debugStringify(newValue)} context: ${context.fabric === undefined ? /* v8 ignore next - defensive */ 'offline' : 'online'}`,
        );
      },
      this.fanComplete?.log,
    );
    this.fanComplete?.subscribeAttribute(
      FanControl,
      'airflowDirection',
      (newValue, oldValue, context) => {
        this.fanComplete?.log.info(
          `Airflow direction changed from ${this.fanDirectionLookup[oldValue]} to ${this.fanDirectionLookup[newValue]} context: ${context.fabric === undefined ? /* v8 ignore next - defensive */ 'offline' : 'online'}`,
        );
      },
      this.fanComplete?.log,
    );

    // *********************** Create a waterLeakDetector device ***********************
    this.waterLeak = new MatterbridgeEndpoint([waterLeakDetector, bridgedNode, powerSource], { id: 'Water leak detector' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Water leak detector', 'WLD00034', 0xfff1, 'Matterbridge', 'Matterbridge WaterLeakDetector')
      .createDefaultPowerSourceRechargeableBatteryClusterServer()
      .createDefaultBooleanStateClusterServer(false)
      .addRequiredClusterServers()
      .addOptionalClusterServers();

    this.waterLeak = await this.addDevice(this.waterLeak);

    // *********************** Create a waterFreezeDetector device ***********************
    this.waterFreeze = new MatterbridgeEndpoint([waterFreezeDetector, bridgedNode, powerSource], { id: 'Water freeze detector' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Water freeze detector', 'WFD00035', 0xfff1, 'Matterbridge', 'Matterbridge WaterFreezeDetector')
      .createDefaultPowerSourceRechargeableBatteryClusterServer()
      .createDefaultBooleanStateClusterServer(false)
      .addRequiredClusterServers()
      .addOptionalClusterServers();

    this.waterFreeze = await this.addDevice(this.waterFreeze);

    // *********************** Create a rainSensor device ***********************
    this.rain = new MatterbridgeEndpoint([rainSensor, bridgedNode, powerSource], { id: 'Rain sensor' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Rain sensor', 'RAI00036', 0xfff1, 'Matterbridge', 'Matterbridge RainSensor')
      .createDefaultPowerSourceRechargeableBatteryClusterServer()
      .createDefaultIdentifyClusterServer()
      .createDefaultBooleanStateClusterServer(false)
      .createDefaultBooleanStateConfigurationClusterServer()
      .addRequiredClusterServers();

    this.rain = await this.addDevice(this.rain);

    // *********************** Create a smokeCoAlarm device ***********************
    this.smokeCo = new MatterbridgeEndpoint([smokeCoAlarm, bridgedNode, powerSource], { id: 'SmokeCo alarm sensor' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('SmokeCo alarm sensor', 'SCA00037', 0xfff1, 'Matterbridge', 'Matterbridge SmokeCo Sensor')
      .createDefaultIdentifyClusterServer()
      .createDefaultSmokeCOAlarmClusterServer(SmokeCoAlarm.AlarmState.Normal, SmokeCoAlarm.AlarmState.Normal)
      .createDefaultPowerSourceReplaceableBatteryClusterServer()
      .createDefaultCarbonMonoxideConcentrationMeasurementClusterServer(100);

    this.smokeCo = await this.addDevice(this.smokeCo);

    // *********************** Create a smokeCoAlarm smoke only device ***********************
    this.smokeOnly = new MatterbridgeEndpoint([smokeCoAlarm, bridgedNode, powerSource], { id: 'Smoke alarm sensor' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Smoke alarm sensor', 'SAL00038', 0xfff1, 'Matterbridge', 'Matterbridge Smoke Sensor')
      .createDefaultIdentifyClusterServer()
      .createSmokeOnlySmokeCOAlarmClusterServer(SmokeCoAlarm.AlarmState.Normal)
      .createDefaultPowerSourceReplaceableBatteryClusterServer();

    this.smokeOnly = await this.addDevice(this.smokeOnly);

    // *********************** Create a smokeCoAlarm co only device ***********************
    this.coOnly = new MatterbridgeEndpoint([smokeCoAlarm, bridgedNode, powerSource], { id: 'Co alarm sensor' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Co alarm sensor', 'COA00039', 0xfff1, 'Matterbridge', 'Matterbridge Co Sensor')
      .createDefaultIdentifyClusterServer()
      .createCoOnlySmokeCOAlarmClusterServer(SmokeCoAlarm.AlarmState.Normal)
      .createDefaultPowerSourceReplaceableBatteryClusterServer()
      .createDefaultCarbonMonoxideConcentrationMeasurementClusterServer(100);

    this.coOnly = await this.addDevice(this.coOnly);

    // *********************** Create an airQuality device ***********************
    this.airQuality = new MatterbridgeEndpoint([airQualitySensor, bridgedNode, powerSource], { id: 'Air quality sensor' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Air quality sensor', 'AQS00040', 0xfff1, 'Matterbridge', 'Matterbridge Air Quality Sensor')
      .createDefaultPowerSourceReplaceableBatteryClusterServer(50, PowerSource.BatChargeLevel.Warning, 2900, 'CR2450', 1)
      .addRequiredClusterServers()
      .addClusterServers([TemperatureMeasurement.id, RelativeHumidityMeasurement.id]) // Apple Home doesn't show the optional TemperatureMeasurement cluster server
      .createDefaultAirQualityClusterServer(AirQuality.AirQualityEnum.Good)
      .createDefaultCarbonMonoxideConcentrationMeasurementClusterServer(10) // Apple Home requires Ppm unit here
      .createDefaultCarbonDioxideConcentrationMeasurementClusterServer(400) // Apple Home requires Ppm unit here
      .createDefaultNitrogenDioxideConcentrationMeasurementClusterServer(1) // Apple Home requires Ugm3 unit here
      .createDefaultOzoneConcentrationMeasurementClusterServer(1) // Apple Home requires Ugm3 unit here
      .createDefaultFormaldehydeConcentrationMeasurementClusterServer(1) // Apple Home doesn't support Formaldehyde!
      .createDefaultPm1ConcentrationMeasurementClusterServer(100) // Apple Home doesn't support Pm1!
      .createDefaultPm25ConcentrationMeasurementClusterServer(100) // Apple Home requires Ugm3 unit here
      .createDefaultPm10ConcentrationMeasurementClusterServer(100) // Apple Home requires Ugm3 unit here
      .createDefaultRadonConcentrationMeasurementClusterServer(100) // Apple Home doesn't support Radon!
      .createDefaultTvocMeasurementClusterServer(100); // Apple Home requires Ugm3 unit here

    this.airQuality = await this.addDevice(this.airQuality);

    // *********************** Create a momentary switch ***********************
    this.momentarySwitch = new MatterbridgeEndpoint([bridgedNode, powerSource], { id: 'Momentary switch composed' }, this.config.debug)
      // Report productId 0x8000 (Matter test ProductId, paired with the default vendorId 0xfff1) so Home Assistant's (vendorId, productId) allowlist can match the ha_entitylabel FixedLabels below.
      .createDefaultBridgedDeviceBasicInformationClusterServer(
        'Momentary switch',
        'MOS00041',
        0xfff1,
        'Matterbridge',
        'Matterbridge Momentary Switch',
        1,
        '1.0.0',
        1,
        '1.0.0',
        'Matter Bridged Endpoint',
        'https://matterbridge.io',
        1,
        0x8000,
      )
      .createDefaultPowerSourceReplaceableBatteryClusterServer(50, PowerSource.BatChargeLevel.Ok, 2900, 'CR2450', 1);
    fireAndForget(this.momentarySwitch.addFixedLabel('composed', 'Compound device'), this.log, `Failed to add fixed label`);

    this.momentarySwitch
      .addChildDeviceType('Momentary switch 1', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.One.namespaceId, tag: CommonNumberTag.One.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Left.namespaceId, tag: CommonPositionTag.Left.tag, label: null },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.LivingRoom.namespaceId, tag: CommonAreaNamespaceTag.LivingRoom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultSwitchClusterServer();

    this.momentarySwitch
      .addChildDeviceType('Momentary switch 2', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.Two.namespaceId, tag: CommonNumberTag.Two.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Middle.namespaceId, tag: CommonPositionTag.Middle.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Left.namespaceId, tag: CommonPositionTag.Left.tag, label: null },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.LivingRoom.namespaceId, tag: CommonAreaNamespaceTag.LivingRoom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultSwitchClusterServer();

    this.momentarySwitch
      .addChildDeviceType('Momentary switch 3', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.Three.namespaceId, tag: CommonNumberTag.Three.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Left.namespaceId, tag: CommonPositionTag.Left.tag, label: null },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.LivingRoom.namespaceId, tag: CommonAreaNamespaceTag.LivingRoom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultSwitchClusterServer();

    const switch4 = this.momentarySwitch
      .addChildDeviceType('Momentary switch 4', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.Four.namespaceId, tag: CommonNumberTag.Four.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Right.namespaceId, tag: CommonPositionTag.Right.tag, label: null },
          { mfgCode: null, namespaceId: SwitchesTag.Custom.namespaceId, tag: SwitchesTag.Custom.tag, label: 'Turn on' },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.Bedroom.namespaceId, tag: CommonAreaNamespaceTag.Bedroom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultMomentarySwitchClusterServer();

    const switch5 = this.momentarySwitch
      .addChildDeviceType('Momentary switch 5', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.Five.namespaceId, tag: CommonNumberTag.Five.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Middle.namespaceId, tag: CommonPositionTag.Middle.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Right.namespaceId, tag: CommonPositionTag.Right.tag, label: null },
          { mfgCode: null, namespaceId: SwitchesTag.Custom.namespaceId, tag: SwitchesTag.Custom.tag, label: 'Turn off' },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.Bedroom.namespaceId, tag: CommonAreaNamespaceTag.Bedroom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultMomentarySwitchClusterServer();

    const switch6 = this.momentarySwitch
      .addChildDeviceType('Momentary switch 6', [genericSwitch], {
        tagList: [
          { mfgCode: null, namespaceId: CommonNumberTag.Seven.namespaceId, tag: CommonNumberTag.Seven.tag, label: null }, // Intentionally use seven here to show when the controllers use it
          { mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: null },
          { mfgCode: null, namespaceId: CommonPositionTag.Right.namespaceId, tag: CommonPositionTag.Right.tag, label: null },
          { mfgCode: null, namespaceId: SwitchesTag.Custom.namespaceId, tag: SwitchesTag.Custom.tag, label: 'Toggle' },
          { mfgCode: null, namespaceId: CommonAreaNamespaceTag.Bedroom.namespaceId, tag: CommonAreaNamespaceTag.Bedroom.tag, label: null },
        ],
      })
      .createDefaultIdentifyClusterServer()
      .createDefaultMomentarySwitchClusterServer();

    this.momentarySwitch = await this.addDevice(this.momentarySwitch);

    if (this.momentarySwitch) {
      // 'name', 'room', 'switch', and 'button' are just tests: no controller currently reads them.
      // 'ha_entitylabel' is different: Home Assistant's Matter integration reads it to override the entity name,
      // for bridged devices whose (vendorId, productId) is in its allowlist (see the Momentary switch productId above).
      await switch4.addFixedLabel('name', 'Switch 4');
      await switch4.addFixedLabel('room', 'Living Room');
      await switch4.addFixedLabel('switch', 'Switch 4');
      await switch4.addFixedLabel('button', 'Button 4');
      await switch4.addFixedLabel('ha_entitylabel', 'Switch 4');

      await switch5.addFixedLabel('name', 'Switch 5');
      await switch5.addFixedLabel('room', 'Living Room');
      await switch5.addFixedLabel('switch', 'Switch 5');
      await switch5.addFixedLabel('button', 'Button 5');
      await switch5.addFixedLabel('ha_entitylabel', 'Switch 5');

      await switch6.addFixedLabel('name', 'Switch 6');
      await switch6.addFixedLabel('room', 'Living Room');
      await switch6.addFixedLabel('switch', 'Switch 6');
      await switch6.addFixedLabel('button', 'Button 6');
      await switch6.addFixedLabel('ha_entitylabel', 'Switch 6');
    }

    // *********************** Create a latching switch *****************************/
    this.latchingSwitch = new MatterbridgeEndpoint([genericSwitch, bridgedNode, powerSource], { id: 'Latching switch' }, this.config.debug)
      .createDefaultBridgedDeviceBasicInformationClusterServer('Latching switch', 'LAS00042', 0xfff1, 'Matterbridge', 'Matterbridge LatchingSwitch')
      .createDefaultIdentifyClusterServer()
      .createDefaultLatchingSwitchClusterServer()
      .createDefaultPowerSourceReplaceableBatteryClusterServer(10, PowerSource.BatChargeLevel.Critical, 2850, 'CR2032', 1);

    this.latchingSwitch = await this.addDevice(this.latchingSwitch);

    // *********************** Create a vacuum *****************************
    /*
    The RVC is supported correctly by the Home app (all commands work).

    The bad news is that right now the Apple Home app only shows the RVC as a single device (not bridged) or a single device in the bridge.

    If the RVC is in a bridge with other devices, the whole Home app crashes... so don't try it. If your controller is Apple Home use server mode for the RVC.
    */
    this.roboticVacuum = new RoboticVacuumCleaner(this.config.enableServerRvc ? 'Robot Vacuum Server' : 'Robot Vacuum', 'RVC00043', {
      mode: this.config.enableServerRvc ? 'server' : undefined,
      currentRunMode: 1,
      supportedRunModes: [
        { label: 'Idle', mode: 1, modeTags: [{ value: RvcRunMode.ModeTag.Idle }] },
        { label: 'Cleaning', mode: 2, modeTags: [{ value: RvcRunMode.ModeTag.Cleaning }] },
        { label: 'Mapping', mode: 3, modeTags: [{ value: RvcRunMode.ModeTag.Mapping }] },
        { label: 'SpotCleaning', mode: 4, modeTags: [{ value: RvcRunMode.ModeTag.Cleaning }, { value: RvcRunMode.ModeTag.Max }] },
      ],
      currentCleanMode: 1,
      supportedCleanModes: [
        { label: 'Vacuum', mode: 1, modeTags: [{ value: RvcCleanMode.ModeTag.Vacuum }] },
        { label: 'Mop', mode: 2, modeTags: [{ value: RvcCleanMode.ModeTag.Mop }] },
        { label: 'Clean', mode: 3, modeTags: [{ value: RvcCleanMode.ModeTag.DeepClean }] },
      ],
      currentPhase: null,
      phaseList: null,
      operationalState: undefined,
      operationalStateList: undefined,
      supportedAreas: [
        {
          areaId: 1,
          mapId: 1,
          areaInfo: { locationInfo: { locationName: 'Living', floorNumber: 0, areaType: CommonAreaNamespaceTag.LivingRoom.tag }, landmarkInfo: null },
        },
        {
          areaId: 2,
          mapId: 1,
          areaInfo: { locationInfo: { locationName: 'Kitchen', floorNumber: 0, areaType: CommonAreaNamespaceTag.Kitchen.tag }, landmarkInfo: null },
        },
        {
          areaId: 3,
          mapId: 2,
          areaInfo: { locationInfo: { locationName: 'Bedroom', floorNumber: 1, areaType: CommonAreaNamespaceTag.Bedroom.tag }, landmarkInfo: null },
        },
        {
          areaId: 4,
          mapId: 2,
          areaInfo: { locationInfo: { locationName: 'Bathroom', floorNumber: 1, areaType: CommonAreaNamespaceTag.Bathroom.tag }, landmarkInfo: null },
        },
      ],
      selectedAreas: [],
      currentArea: 1,
      supportedMaps: [
        {
          mapId: 1,
          name: 'Ground floor',
        },
        {
          mapId: 2,
          name: 'First floor',
        },
      ],
    });
    if (this.config.enableServerRvc) {
      this.log.notice('RVC is in server mode so it has its own QR code (it shows in the "Devices" panel of the Home page)');
    }
    this.roboticVacuum = await this.addDevice(this.roboticVacuum);

    // *********************** Create a water heater ***************************
    this.waterHeater = new WaterHeater('Water Heater', 'WHT00044', {
      waterTemperature: 50,
      targetWaterTemperature: 60,
      minHeatSetpointLimit: 20,
      maxHeatSetpointLimit: 80,
      // HeaterTypes is a fixed attribute advertising the heat sources the water heater can call on.
      // Both immersion elements are declared because the simulation below drives immersionElement2 during boost.
      heaterTypes: { immersionElement1: true, immersionElement2: true },
      tankPercentage: 85,
      tankVolume: 200,
      estimatedHeatRequired: 2_500_000,
      voltage: 220_000,
      current: 1_000,
      power: 220_000,
      energy: 12_000_000,
      absMinPower: 500_000,
      absMaxPower: 3_000_000,
    });
    this.waterHeater = await this.addDevice(this.waterHeater);
    await this.waterHeater?.getChildEndpointById('ElectricalSensor')?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.waterHeater.log);

    // *********************** Create an Evse ***************************
    this.evse = new Evse('Evse', 'EVS00045', {
      currentMode: 1,
      supportedModes: [
        { label: 'On demand', mode: 1, modeTags: [{ value: EnergyEvseMode.ModeTag.Manual }] },
        { label: 'Scheduled', mode: 2, modeTags: [{ value: EnergyEvseMode.ModeTag.TimeOfUse }] },
        { label: 'Solar Charging', mode: 3, modeTags: [{ value: EnergyEvseMode.ModeTag.SolarCharging }] },
        { label: 'Solar Charging Scheduled', mode: 4, modeTags: [{ value: EnergyEvseMode.ModeTag.SolarCharging }, { value: EnergyEvseMode.ModeTag.TimeOfUse }] },
      ],
      state: EnergyEvse.State.PluggedInCharging,
      supplyState: EnergyEvse.SupplyState.ChargingEnabled,
      faultState: EnergyEvse.FaultState.NoError,
      voltage: 220_000, // 220 volt
      current: 10_000, // 10 ampere
      power: 2_200_000, // 2200 watt
      energy: 1_000_000, // 1 kWh
      absMinPower: 500_000, // 500 Wh
      absMaxPower: 32_000_000, // 32 kWh
    });
    this.evse = await this.addDevice(this.evse);
    await this.evse?.getChildEndpointById('ElectricalSensor')?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.evse.log);

    // *********************** Create a SolarPower **************************
    this.solarPower = new SolarPower('Solar Power', 'SOL00046', {
      voltage: 220_000, // 220 volt
      current: 10_000, // 10 ampere
      power: 2200_000, // 2200 watt
      energyExported: 2_200_000, // 2.2 kWh
      absMinPower: 0, // 0 kWh
      absMaxPower: 500_000, // 500 Wh
    });
    this.solarPower.addPanel('Panel 1', CommonNumberTag.One);
    this.solarPower.addPanel('Panel 2', CommonNumberTag.Two);
    this.solarPower.addPanel('Panel 3', CommonNumberTag.Three);
    this.solarPower.addPanel('Panel 4', CommonNumberTag.Four);

    this.solarPower = await this.addDevice(this.solarPower);
    await this.solarPower?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.solarPower.log);

    // *********************** Create a BatteryStorage **************************
    this.batteryStorage = new BatteryStorage('Battery Storage', 'BST00047', {
      batPercentRemaining: 75,
      batChargeLevel: PowerSource.BatChargeLevel.Ok,
      voltage: 220_000, // 220 volt
      current: 10_000, // 10 ampere
      power: 2_200_000, // 2200 watt
      energyImported: 1_000_000, // 1 kWh
      energyExported: 2_000_000, // 2 kWh
      absMinPower: -2_000_000, // -2 kWh
      absMaxPower: 3_000_000, // 3 kWh
    });
    this.batteryStorage = await this.addDevice(this.batteryStorage);
    await this.batteryStorage?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.batteryStorage.log);

    // *********************** Create an HeatPump **************************
    this.heatPump = new HeatPump('Heat Pump', 'HPU00048', {
      voltage: 220_000, // 220 volt
      current: 10_000, // 10 ampere
      power: 2_200_000, // 2200 watt
      energyImported: 1_000_000, // 1 kWh
      absMinPower: 500_000, // 500 watt
      absMaxPower: 3_000_000, // 3 kWh
    });
    this.heatPump = await this.addDevice(this.heatPump);
    await this.heatPump?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.heatPump.log);

    // *********************** Create a LaundryWasher **************************
    this.laundryWasher = new LaundryWasher('Laundry Washer', 'LWA00049');
    this.laundryWasher = await this.addDevice(this.laundryWasher);

    // *********************** Create a LaundryDryer **************************
    this.laundryDryer = new LaundryDryer('Laundry Dryer', 'LDR00050');
    this.laundryDryer = await this.addDevice(this.laundryDryer);

    // *********************** Create a Dishwasher **************************
    this.dishwasher = new Dishwasher('Dishwasher', 'DSW00051');
    this.dishwasher = await this.addDevice(this.dishwasher);

    // *********************** Create an Extractor Hood **************************
    this.extractorHood = new ExtractorHood('Extractor Hood', 'EXH00052');
    this.extractorHood = await this.addDevice(this.extractorHood);

    // *********************** Create an Microwave Oven **************************
    this.microwaveOven = new MicrowaveOven('Microwave Oven', 'MWO00053');
    this.microwaveOven = await this.addDevice(this.microwaveOven);

    // *********************** Create an Oven **************************
    this.oven = new Oven('Oven', 'OVN00054');
    const ovenUpperCabinet = this.oven.addCabinet('Upper Cabinet', {
      tagList: [{ mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: CommonPositionTag.Top.label }],
      currentMode: 2,
      supportedModes: [
        { label: 'Bake', mode: 1, modeTags: [{ value: OvenMode.ModeTag.Bake }] },
        { label: 'Convection', mode: 2, modeTags: [{ value: OvenMode.ModeTag.Convection }] },
        { label: 'Grill', mode: 3, modeTags: [{ value: OvenMode.ModeTag.Grill }] },
        { label: 'Roast', mode: 4, modeTags: [{ value: OvenMode.ModeTag.Roast }] },
        { label: 'Clean', mode: 5, modeTags: [{ value: OvenMode.ModeTag.Clean }] },
        { label: 'Convection Bake', mode: 6, modeTags: [{ value: OvenMode.ModeTag.ConvectionBake }] },
        { label: 'Convection Roast', mode: 7, modeTags: [{ value: OvenMode.ModeTag.ConvectionRoast }] },
        { label: 'Warming', mode: 8, modeTags: [{ value: OvenMode.ModeTag.Warming }] },
        { label: 'Proofing', mode: 9, modeTags: [{ value: OvenMode.ModeTag.Proofing }] },
        { label: 'Steam', mode: 10, modeTags: [{ value: OvenMode.ModeTag.Steam }] },
      ],
      targetTemperature: 180 * 100,
      minTemperature: 100 * 100,
      maxTemperature: 300 * 100,
      step: 10 * 100,
      currentTemperature: 20 * 100,
      operationalState: OperationalState.OperationalStateEnum.Stopped,
      currentPhase: 2,
      phaseList: ['pre-heating', 'pre-heated', 'cooling down'],
    });
    // Enable the TemperatureAlarm OverTemperature feature directly on the cabinet endpoint.
    // Provisional cluster (Matter 1.6.1) missing from the chip-test harness bindings: skipped in chip-test mode.
    // v8 ignore else - provisional cluster not supported by the chip-test harness
    if (process.env.MATTERBRIDGE_CHIP_TEST !== '1') {
      ovenUpperCabinet.createDefaultTemperatureAlarmClusterServer(280_00);
    }
    const ovenLowerCabinet = this.oven.addCabinet('Lower Cabinet', {
      tagList: [{ mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: CommonPositionTag.Bottom.label }],
      currentMode: 3,
      supportedModes: [
        { label: 'Convection', mode: 1, modeTags: [{ value: OvenMode.ModeTag.Convection }] },
        { label: 'Clean', mode: 2, modeTags: [{ value: OvenMode.ModeTag.Clean }] },
        { label: 'Steam', mode: 3, modeTags: [{ value: OvenMode.ModeTag.Steam }] },
        { label: 'Bake', mode: 4, modeTags: [{ value: OvenMode.ModeTag.Bake }] },
      ],
      targetTemperature: 200 * 100,
      minTemperature: 100 * 100,
      maxTemperature: 300 * 100,
      step: 10 * 100,
      currentTemperature: 200 * 100,
      operationalState: OperationalState.OperationalStateEnum.Running,
      currentPhase: 1,
      phaseList: ['pre-heating', 'pre-heated', 'cooling down'],
    });
    // Enable the TemperatureAlarm OverTemperature feature directly on the cabinet endpoint.
    // Provisional cluster (Matter 1.6.1) missing from the chip-test harness bindings: skipped in chip-test mode.
    // v8 ignore else - provisional cluster not supported by the chip-test harness
    if (process.env.MATTERBRIDGE_CHIP_TEST !== '1') {
      ovenLowerCabinet.createDefaultTemperatureAlarmClusterServer(280_00);
    }
    this.oven = await this.addDevice(this.oven);

    // *********************** Create an Cooktop **************************
    this.cooktop = new Cooktop('Cooktop', 'CKT00055');
    this.cooktop.addSurface('Surface Top Left', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: CommonPositionTag.Top.label },
        { mfgCode: null, namespaceId: CommonPositionTag.Left.namespaceId, tag: CommonPositionTag.Left.tag, label: CommonPositionTag.Left.label },
      ],
    });
    this.cooktop.addSurface('Surface Top Right', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: CommonPositionTag.Top.label },
        { mfgCode: null, namespaceId: CommonPositionTag.Right.namespaceId, tag: CommonPositionTag.Right.tag, label: CommonPositionTag.Right.label },
      ],
    });
    this.cooktop.addSurface('Surface Bottom Left', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: CommonPositionTag.Bottom.label },
        { mfgCode: null, namespaceId: CommonPositionTag.Left.namespaceId, tag: CommonPositionTag.Left.tag, label: CommonPositionTag.Left.label },
      ],
    });
    this.cooktop.addSurface('Surface Bottom Right', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: CommonPositionTag.Bottom.label },
        { mfgCode: null, namespaceId: CommonPositionTag.Right.namespaceId, tag: CommonPositionTag.Right.tag, label: CommonPositionTag.Right.label },
      ],
    });
    this.cooktop = await this.addDevice(this.cooktop);

    // *********************** Create an Refrigerator **************************
    const refrigerator = new Refrigerator('Refrigerator', 'REF00056');
    const refrigeratorTopCabinet = refrigerator.addCabinet('Refrigerator Top', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Top.namespaceId, tag: CommonPositionTag.Top.tag, label: 'Refrigerator Top' },
        { mfgCode: null, namespaceId: RefrigeratorTag.Refrigerator.namespaceId, tag: RefrigeratorTag.Refrigerator.tag, label: RefrigeratorTag.Refrigerator.label },
      ],
      targetTemperature: 12 * 100,
      minTemperature: 5 * 100,
      maxTemperature: 20 * 100,
      step: 1 * 100,
      currentTemperature: 1200,
    });
    // Enable the TemperatureAlarm UnderTemperature feature directly on the cabinet endpoint.
    // Provisional cluster (Matter 1.6.1) missing from the chip-test harness bindings: skipped in chip-test mode.
    // v8 ignore else - provisional cluster not supported by the chip-test harness
    if (process.env.MATTERBRIDGE_CHIP_TEST !== '1') {
      refrigeratorTopCabinet.createDefaultTemperatureAlarmClusterServer(20_00, 5_00);
    }
    const freezerBottomCabinet = refrigerator.addCabinet('Freezer Bottom', {
      tagList: [
        { mfgCode: null, namespaceId: CommonPositionTag.Bottom.namespaceId, tag: CommonPositionTag.Bottom.tag, label: 'Freezer Bottom' },
        { mfgCode: null, namespaceId: RefrigeratorTag.Freezer.namespaceId, tag: RefrigeratorTag.Freezer.tag, label: RefrigeratorTag.Freezer.label },
      ],
      targetTemperature: -18 * 100,
      minTemperature: -25 * 100,
      maxTemperature: -10 * 100,
      step: 1 * 100,
      currentTemperature: -1800,
    });
    // Enable the TemperatureAlarm UnderTemperature feature directly on the cabinet endpoint.
    // Provisional cluster (Matter 1.6.1) missing from the chip-test harness bindings: skipped in chip-test mode.
    // v8 ignore else - provisional cluster not supported by the chip-test harness
    if (process.env.MATTERBRIDGE_CHIP_TEST !== '1') {
      freezerBottomCabinet.createDefaultTemperatureAlarmClusterServer(-5_00, -30_00);
    }
    this.refrigerator = await this.addDevice(refrigerator);

    // *********************** Create a airConditioner device ***********************
    this.airConditioner = new AirConditioner('Air Conditioner', 'ACO00027', {
      localTemperature: 20,
      occupiedCoolingSetpoint: 22,
      occupiedHeatingSetpoint: 18,
      maxHeatSetpointLimit: 49,
      minCoolSetpointLimit: 1,
      fanMode: FanControl.FanMode.Auto,
    })
      .createDefaultTemperatureMeasurementClusterServer(20 * 100)
      .createDefaultRelativeHumidityMeasurementClusterServer(50 * 100)
      .addRequiredClusterServers();

    this.airConditioner = await this.addDevice(this.airConditioner);

    this.airConditioner?.addCommandHandler('identify', ({ request: { identifyTime } }) => {
      this.airConditioner?.log.info(`Command identify called identifyTime:${identifyTime}`);
    });
    // Dead front OnOff cluster
    this.airConditioner?.addCommandHandler('on', async () => {
      this.airConditioner?.log.info('Command on called');
      await this.airConditioner?.setAttribute(Thermostat.id, 'localTemperature', 20 * 100, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(TemperatureMeasurement.id, 'measuredValue', 20 * 100, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', 50 * 100, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(FanControl.id, 'percentSetting', 50, this.airConditioner?.log);
    });
    this.airConditioner?.addCommandHandler('off', async () => {
      this.airConditioner?.log.info('Command off called');
      await this.airConditioner?.setAttribute(Thermostat.id, 'localTemperature', null, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(TemperatureMeasurement.id, 'measuredValue', null, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', null, this.airConditioner?.log);
      await this.airConditioner?.setAttribute(FanControl.id, 'percentSetting', 0, this.airConditioner?.log);
    });
    // Fan component of AirConditioner
    this.airConditioner?.subscribeAttribute(
      FanControl,
      'fanMode',
      (newValue, oldValue, context) => {
        this.airConditioner?.log.info(
          `Fan mode changed from ${this.fanModeLookup[oldValue]} to ${this.fanModeLookup[newValue]} context: ${context.fabric === undefined ? 'offline' : 'online'}`,
        );
      },
      this.airConditioner?.log,
    );
    this.airConditioner?.subscribeAttribute(
      FanControl,
      'percentSetting',
      (newValue, oldValue, context) =>
        void (async (): Promise<void> => {
          this.airConditioner?.log.info(`Percent setting changed from ${oldValue} to ${newValue} context: ${context.fabric === undefined ? 'offline' : 'online'}`);
          if (context.fabric === undefined) return; // Do not set attributes when offline
          // v8 ignore else -- defensive check for newValue
          if (newValue === null || isValidNumber(newValue, 0, 100)) await this.airConditioner?.setAttribute(FanControl, 'percentCurrent', newValue ?? 50, this.airConditioner?.log);
        })(),
      this.airConditioner?.log,
    );

    // *********************** Create a basic video player device ***********************
    this.basicVideoPlayer = new BasicVideoPlayer('BasicVideoPlayer', 'BVP00062');
    this.basicVideoPlayer = await this.addDevice(this.basicVideoPlayer);
    this.basicVideoPlayer
      ?.addCommandHandler('MediaPlayback.play', () => {
        this.basicVideoPlayer?.log.info(`Command play called`);
      })
      .addCommandHandler('MediaPlayback.pause', () => {
        this.basicVideoPlayer?.log.info(`Command pause called`);
      })
      .addCommandHandler('MediaPlayback.stop', () => {
        this.basicVideoPlayer?.log.info(`Command stop called`);
      })
      .addCommandHandler('MediaPlayback.previous', () => {
        this.basicVideoPlayer?.log.info(`Command previous called`);
      })
      .addCommandHandler('MediaPlayback.next', () => {
        this.basicVideoPlayer?.log.info(`Command next called`);
      })
      .addCommandHandler('MediaPlayback.skipForward', () => {
        this.basicVideoPlayer?.log.info(`Command skipForward called`);
      })
      .addCommandHandler('MediaPlayback.skipBackward', () => {
        this.basicVideoPlayer?.log.info(`Command skipBackward called`);
      })
      .addCommandHandler('KeypadInput.sendKey', ({ request: { keyCode } }) => {
        this.basicVideoPlayer?.log.info(`Command sendKey with ${keyCode} called`);
      });

    // *********************** Create a casting video player device ***********************
    // this.castingVideoPlayer = new CastingVideoPlayer('CastingVideoPlayer', 'CVP00063');
    // this.castingVideoPlayer = (await this.addDevice(this.castingVideoPlayer)) as CastingVideoPlayer | undefined;

    // *********************** Create a Speaker device ***********************
    this.speaker = new Speaker('Speaker', 'SPE00057', { muted: false, volume: 100 });
    this.speaker = await this.addDevice(this.speaker);

    // *********************** Create a bidirectional (V2X) Evse ***************************
    // Added last so the endpoint numbers of the devices above don't change.
    this.evseV2x = new Evse('Evse V2X', 'EVS00091', {
      currentMode: 4, // The default modes include 'Home to vehicle and Vehicle to home' (V2X) when v2x is enabled
      state: EnergyEvse.State.PluggedInDischarging,
      supplyState: EnergyEvse.SupplyState.Enabled, // Both charging and discharging are enabled
      faultState: EnergyEvse.FaultState.NoError,
      voltage: 230_000, // 230 volt
      current: -16_000, // -16 ampere: the vehicle is discharging into the home
      power: -3_680_000, // -3680 watt: the vehicle is discharging into the home
      energy: 1_000_000, // 1 kWh
      absMinPower: -11_000_000, // -11 kW: maximum discharge power
      absMaxPower: 11_000_000, // 11 kW: maximum charge power
      esaCanGenerate: true, // The DEM can export power
      stateOfCharge: 80, // SoCReporting feature: the vehicle reports 80%
      batteryCapacity: 60_000_000, // 60 kWh
      v2x: true, // V2X feature: bidirectional charging with the EnableDischarging command
    });
    this.evseV2x = await this.addDevice(this.evseV2x);
    await this.evseV2x?.getChildEndpointById('ElectricalSensor')?.setAttribute(ElectricalPowerMeasurement.id, 'frequency', 50_000, this.evseV2x.log);
    // Update the electrical sensor as soon as a command (or the expiry of its permission) changes the state or the current limits.
    for (const attribute of ['state', 'maximumChargeCurrent', 'maximumDischargeCurrent']) {
      this.evseV2x?.subscribeAttribute(
        EnergyEvse.id,
        attribute,
        () => {
          void this.updateEvseV2xPower();
        },
        this.evseV2x.log,
      );
    }
  }

  // This is just a helper to execute the intervals callbacks immediately without waiting for the interval time, useful for testing
  intervals: { interval: NodeJS.Timeout; callback: () => Promise<void> }[] = [];

  addInterval(callback: () => Promise<void>, intervalTime: number): NodeJS.Timeout {
    /* v8 ignore next line because we want fireAndForget here to avoid unhandled promise rejections if the callback fails */
    const interval = setInterval(() => fireAndForget(callback(), this.log, `Failed to execute interval callback`), intervalTime);
    this.intervals.push({ interval, callback });
    return interval;
  }

  async executeIntervals(times: number, pauseTime: number = 100): Promise<void> {
    for (let i = 0; i < times; i += 1) {
      for (const { callback } of this.intervals) {
        await callback();
      }
      // v8 ignore else
      if (pauseTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, pauseTime));
      }
    }
  }

  clearIntervals(): void {
    this.intervals.forEach(({ interval }) => clearInterval(interval));
    this.intervals = [];
  }

  override async onConfigure(): Promise<void> {
    await super.onConfigure();
    this.log.info(`Configuring platform ${this.config.name}...`);

    // CurrentMode is persistent: force the V2X mode at each start, so it matches the discharging state of the example.
    await this.evseV2x?.setAttribute(EnergyEvseMode.id, 'currentMode', 4, this.evseV2x.log);

    // Offer up to 16 A in both directions. Keep a lower limit set by a controller, and the zero limits when the Evse is disabled.
    if (this.evseV2x?.getAttribute(EnergyEvse.id, 'supplyState', this.evseV2x.log) === EnergyEvse.SupplyState.Enabled) {
      const { charge, discharge } = this.getEvseV2xCurrentLimits();
      await this.evseV2x.setAttribute(EnergyEvse.id, 'maximumChargeCurrent', charge, this.evseV2x.log);
      await this.evseV2x.setAttribute(EnergyEvse.id, 'maximumDischargeCurrent', discharge || EVSE_V2X_MAX_CURRENT, this.evseV2x.log);
    }

    // Use interval for appliances animation
    if (this.config.useInterval) {
      this.addInterval(async () => {
        this.log.info(`Appliances animation phase ${this.phase}`);

        // Dead front and onOff for Appliances
        if (this.phase === 0) {
          // Set dead front onOff true for Appliances: brings the appliances out of the "dead front" state
          if (this.airConditioner || this.laundryWasher || this.laundryDryer || this.dishwasher) this.log.info(`Set appliances dead front OnOff to true`);
          await this.airConditioner?.setAttribute(OnOff.id, 'onOff', true, this.airConditioner.log);
          await this.laundryWasher?.setAttribute(OnOff.id, 'onOff', true, this.laundryWasher.log);
          await this.laundryDryer?.setAttribute(OnOff.id, 'onOff', true, this.laundryDryer.log);
          await this.dishwasher?.setAttribute(OnOff.id, 'onOff', true, this.dishwasher.log);

          // Set offOnly onOff cluster to true for Cooktop and the Surfaces: brings the appliances on
          this.cooktop?.log.info(`Set Cooktop offOnly onOff clusters to true`);
          await this.cooktop?.setAttribute(OnOff.id, 'onOff', true, this.cooktop.log);
          await this.cooktop?.getChildEndpointById('SurfaceTopLeft')?.setAttribute(OnOff.id, 'onOff', true, this.cooktop?.log);
          await this.cooktop?.getChildEndpointById('SurfaceTopRight')?.setAttribute(OnOff.id, 'onOff', true, this.cooktop?.log);
        }

        if (this.roboticVacuum) {
          // RvcRunMode: 1 = Idle 2 = Cleaning 3 = Mapping 4 = Cleaning + Max
          // RvcCleanMode 1 = Vacuum 2 = Mop 3 = Clean
          if (this.phase === 0) {
            this.roboticVacuum.log.info(`RVC: Reset to Idle, Vacuum, Docked`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 200, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batChargeState', PowerSource.BatChargeState.IsAtFullCharge, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batVoltage', 6000, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcCleanMode', 'currentMode', 1, this.roboticVacuum.log); // Vacuum
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Docked, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
          }
          if (this.phase === 1) {
            this.roboticVacuum.log.info(`RVC: start cleaning...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batChargeState', PowerSource.BatChargeState.IsNotCharging, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batVoltage', 5900, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 2, this.roboticVacuum.log); // Cleaning
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Running, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('ServiceArea', 'currentArea', 1, this.roboticVacuum.log); // Living
            await this.roboticVacuum.setAttribute('ServiceArea', 'estimatedEndTime', Math.floor(Date.now() / 1000) + 300, this.roboticVacuum.log); // Epoch time in seconds
          }
          if (this.phase === 2) {
            this.roboticVacuum.log.info(`RVC: pause cleaning...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 180, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 2, this.roboticVacuum.log); // Cleaning
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Paused, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
          }
          if (this.phase === 3) {
            this.roboticVacuum.log.info(`RVC: resume cleaning...`);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 2, this.roboticVacuum.log); // Cleaning
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Running, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('ServiceArea', 'currentArea', 2, this.roboticVacuum.log); // Kitchen
            await this.roboticVacuum.setAttribute('ServiceArea', 'estimatedEndTime', Math.floor(Date.now() / 1000) + 180, this.roboticVacuum.log); // Epoch time in seconds
          }
          if (this.phase === 4) {
            this.roboticVacuum.log.info(`RVC: stop cleaning...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 160, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Stopped, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('ServiceArea', 'estimatedEndTime', null, this.roboticVacuum.log); // A value of null means that the operation has completed.
          }
          if (this.phase === 5) {
            this.roboticVacuum.log.info(`RVC: going home...`);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.SeekingCharger, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
          }
          if (this.phase === 6) {
            this.roboticVacuum.log.info(`RVC: charging...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 180, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batChargeState', PowerSource.BatChargeState.IsCharging, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batVoltage', 6100, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Charging, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('ServiceArea', 'currentArea', 1, this.roboticVacuum.log); // Living
          }
          if (this.phase === 7) {
            this.roboticVacuum.log.info(`RVC: charging...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 190, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Charging, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
          }
          if (this.phase === 8) {
            this.roboticVacuum.log.info(`RVC: docked...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 200, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batChargeState', PowerSource.BatChargeState.IsAtFullCharge, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batVoltage', 6000, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Docked, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.NoError }, this.roboticVacuum.log);
          }
          if (this.phase === 9) {
            this.roboticVacuum.log.info(`RVC: error DustBinFull...`);
            await this.roboticVacuum.setAttribute('PowerSource', 'batPercentRemaining', 200, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batChargeState', PowerSource.BatChargeState.IsAtFullCharge, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('PowerSource', 'batVoltage', 6000, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcRunMode', 'currentMode', 1, this.roboticVacuum.log); // Idle
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalState', RvcOperationalState.OperationalState.Error, this.roboticVacuum.log);
            await this.roboticVacuum.setAttribute('RvcOperationalState', 'operationalError', { errorStateId: RvcOperationalState.ErrorState.DustBinFull }, this.roboticVacuum.log);
          }
        }

        if (this.oven) {
          const upperCabinet = this.oven.getChildEndpointById('UpperCabinet');
          const lowerCabinet = this.oven.getChildEndpointById('LowerCabinet');
          if (this.phase === 0) {
            await upperCabinet?.setAttribute('OvenMode', 'currentMode', 3, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 190 * 100, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 2000, upperCabinet.log);

            await lowerCabinet?.setAttribute('OvenMode', 'currentMode', 3, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 210 * 100, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 2000, lowerCabinet.log);
          }
          if (this.phase === 1) {
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Running, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 0, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 200 * 100, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 5000, upperCabinet.log);

            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Running, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 0, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 220 * 100, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 5000, lowerCabinet.log);
          }
          if (this.phase === 2) {
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Running, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 1, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 190 * 100, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 19000, upperCabinet.log);

            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Running, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 1, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 200 * 100, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 20000, lowerCabinet.log);
          }
          if (this.phase === 8) {
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 190 * 100, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 10000, upperCabinet.log);

            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 200 * 100, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 10000, lowerCabinet.log);
          }
          if (this.phase === 9) {
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, upperCabinet.log);
            await upperCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 190 * 100, upperCabinet.log);
            await upperCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 5000, upperCabinet.log);

            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'operationalState', OperationalState.OperationalStateEnum.Stopped, lowerCabinet.log);
            await lowerCabinet?.setAttribute('OvenCavityOperationalState', 'currentPhase', 2, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureControl', 'temperatureSetpoint', 200 * 100, lowerCabinet.log);
            await lowerCabinet?.setAttribute('TemperatureMeasurement', 'measuredValue', 5000, lowerCabinet.log);
          }
        }

        if (this.heatPump) {
          const optOutState = this.heatPump?.getAttribute('DeviceEnergyManagement', 'optOutState', this.heatPump.log);
          if (optOutState === DeviceEnergyManagement.OptOutState.NoOptOut)
            await this.heatPump?.setAttribute('DeviceEnergyManagement', 'optOutState', DeviceEnergyManagement.OptOutState.LocalOptOut, this.heatPump.log);
          if (optOutState === DeviceEnergyManagement.OptOutState.LocalOptOut)
            await this.heatPump?.setAttribute('DeviceEnergyManagement', 'optOutState', DeviceEnergyManagement.OptOutState.GridOptOut, this.heatPump.log);
          if (optOutState === DeviceEnergyManagement.OptOutState.GridOptOut)
            await this.heatPump?.setAttribute('DeviceEnergyManagement', 'optOutState', DeviceEnergyManagement.OptOutState.OptOut, this.heatPump.log);
          if (optOutState === DeviceEnergyManagement.OptOutState.OptOut)
            await this.heatPump?.setAttribute('DeviceEnergyManagement', 'optOutState', DeviceEnergyManagement.OptOutState.NoOptOut, this.heatPump.log);
        }

        if (this.refrigerator) {
          if (this.phase === 0) {
            const refrigerator = this.refrigerator.getChildEndpointById('RefrigeratorTop');
            // 1 Auto 2 RapidCool
            await this.refrigerator.setAttribute('RefrigeratorAndTemperatureControlledCabinetMode', 'currentMode', 1, this.refrigerator.log);
            await refrigerator?.setAttribute('TemperatureControl', 'temperatureSetpoint', 9 * 100, refrigerator.log);
            await refrigerator?.setAttribute('TemperatureMeasurement', 'measuredValue', 1200, refrigerator.log);

            // 1 Auto 2 RapidFreeze
            const freezer = this.refrigerator.getChildEndpointById('FreezerBottom');
            await this.refrigerator.setAttribute('RefrigeratorAndTemperatureControlledCabinetMode', 'currentMode', 1, this.refrigerator.log);
            await freezer?.setAttribute('TemperatureControl', 'temperatureSetpoint', -18 * 100, freezer.log);
            await freezer?.setAttribute('TemperatureMeasurement', 'measuredValue', -1000, freezer.log);
          }
          if (this.phase === 1) await this.refrigerator.setDoorOpenState(true);
          if (this.phase === 4) await this.refrigerator.setDoorOpenState(false);
          if (this.phase === 5) {
            const refrigerator = this.refrigerator.getChildEndpointById('RefrigeratorTop');
            // 1 Auto 2 RapidCool
            await this.refrigerator.setAttribute('RefrigeratorAndTemperatureControlledCabinetMode', 'currentMode', 2, this.refrigerator.log);
            await refrigerator?.setAttribute('TemperatureControl', 'temperatureSetpoint', 10 * 100, refrigerator.log);
            await refrigerator?.setAttribute('TemperatureMeasurement', 'measuredValue', 1000, refrigerator.log);

            const freezer = this.refrigerator.getChildEndpointById('FreezerBottom');
            // 1 Auto 2 RapidFreeze
            await this.refrigerator.setAttribute('RefrigeratorAndTemperatureControlledCabinetMode', 'currentMode', 2, this.refrigerator.log);
            await freezer?.setAttribute('TemperatureControl', 'temperatureSetpoint', -24 * 100, freezer.log);
            await freezer?.setAttribute('TemperatureMeasurement', 'measuredValue', -1500, freezer.log);
          }
          if (this.phase === 6) await this.refrigerator.setDoorOpenState(true);
          if (this.phase === 9) await this.refrigerator.setDoorOpenState(false);
        }
        this.phase += 1;
        this.phase = this.phase >= 10 ? 0 : this.phase;
      }, 10 * 1000);
    }

    // Use interval for sensor updates
    if (this.config.useInterval) {
      this.addInterval(
        async () => {
          let value = this.door?.getAttribute(BooleanState.id, 'stateValue', this.door.log);
          if (isValidBoolean(value)) {
            value = !value;
            await this.door?.setAttribute(BooleanState.id, 'stateValue', value, this.door.log);
            this.door?.log.info(`Set door stateValue to ${value}`);
          }

          const occupancyValue = this.occupancy?.getAttribute(OccupancySensing, 'occupancy', this.occupancy.log);
          if (isValidObject(occupancyValue, 1)) {
            occupancyValue.occupied = !occupancyValue.occupied;
            await this.occupancy?.setAttribute(OccupancySensing.id, 'occupancy', occupancyValue, this.occupancy.log);
            this.occupancy?.log.info(`Set occupancy to ${occupancyValue.occupied}`);
          }

          value = this.illuminance?.getAttribute(IlluminanceMeasurement.id, 'measuredValue', this.illuminance.log);
          if (isValidNumber(value, 0, 0xfffe)) {
            value = matterToLux(value);
            value = value + 10 < 500 ? value + 10 : 1;
            await this.illuminance?.setAttribute(IlluminanceMeasurement.id, 'measuredValue', luxToMatter(value), this.illuminance.log);
            this.illuminance?.log.info(`Set illuminance measuredValue to ${value}`);
          }

          value = this.temperature?.getAttribute(TemperatureMeasurement.id, 'measuredValue', this.temperature.log);
          if (isValidNumber(value, 0, 0xfffe)) {
            value = value + 100 < 3000 ? value + 100 : 1000;
            await this.temperature?.setAttribute(TemperatureMeasurement.id, 'measuredValue', value, this.temperature.log);
            await this.climate?.getChildEndpointById('Temperature')?.setAttribute(TemperatureMeasurement.id, 'measuredValue', value, this.climate.log);
            this.temperature?.log.info(`Set temperature measuredValue to ${value}`);
          }

          value = this.humidity?.getAttribute(RelativeHumidityMeasurement.id, 'measuredValue', this.humidity.log);
          if (isValidNumber(value, 0, 0xfffe)) {
            value = value + 100 < 10000 ? value + 100 : 100;
            await this.humidity?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', value, this.humidity.log);
            await this.climate?.getChildEndpointById('Humidity')?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', value, this.climate.log);
            this.humidity?.log.info(`Set humidity measuredValue to ${value}`);
          }

          value = this.pressure?.getAttribute(PressureMeasurement.id, 'measuredValue', this.pressure.log);
          if (isValidNumber(value, 0, 0xfffe)) {
            value = value + 10 < 9900 ? value + 10 : 8600;
            await this.pressure?.setAttribute(PressureMeasurement.id, 'measuredValue', value, this.pressure.log);
            await this.climate?.getChildEndpointById('Pressure')?.setAttribute(PressureMeasurement.id, 'measuredValue', value, this.climate.log);
            this.pressure?.log.info(`Set pressure measuredValue to ${value}`);
          }

          value = this.flow?.getAttribute(FlowMeasurement.id, 'measuredValue', this.flow.log);
          if (isValidNumber(value, 0, 0xfffe)) {
            value = value + 1 < 50 ? value + 1 : 1;
            await this.flow?.setAttribute(FlowMeasurement.id, 'measuredValue', value, this.flow.log);
            this.flow?.log.info(`Set flow measuredValue to ${value}`);
          }
        },
        60 * 1000 + 900,
      );
    }

    // Set switch to off
    await this.switch?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.switch.log);
    await this.mountedOnOffSwitch?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.mountedOnOffSwitch.log);
    await this.mountedOnOffSwitchLegacy?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.mountedOnOffSwitchLegacy.log);
    this.switch?.log.info(`Set switch initial onOff to ${this.intervalOnOff}`);
    if (this.config.useInterval) {
      // Toggle switch onOff every minute
      this.addInterval(
        async () => {
          await this.switch?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.switch.log);
          await this.mountedOnOffSwitch?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.mountedOnOffSwitch.log);
          await this.mountedOnOffSwitchLegacy?.setAttribute(OnOff.id, 'onOff', this.intervalOnOff, this.mountedOnOffSwitchLegacy.log);
          this.log.info(`Set switches onOff to ${this.intervalOnOff}`);
          this.intervalOnOff = !this.intervalOnOff;
        },
        60 * 1000 + 100,
      );
    }

    // Set light on/off to off
    await this.lightOnOff?.setAttribute(OnOff.id, 'onOff', false, this.lightOnOff.log);
    this.lightOnOff?.log.info('Set light initial onOff to false.');

    // Set dimmer on/off to off
    await this.dimmer?.setAttribute(OnOff.id, 'onOff', false, this.dimmer.log);
    await this.dimmer?.setAttribute(LevelControl.id, 'currentLevel', 1, this.dimmer.log);
    await this.mountedDimmerSwitch?.setAttribute(OnOff.id, 'onOff', false, this.mountedDimmerSwitch.log);
    await this.mountedDimmerSwitch?.setAttribute(LevelControl.id, 'currentLevel', 1, this.mountedDimmerSwitch.log);
    await this.mountedDimmerSwitchLegacy?.setAttribute(OnOff.id, 'onOff', false, this.mountedDimmerSwitchLegacy.log);
    await this.mountedDimmerSwitchLegacy?.setAttribute(LevelControl.id, 'currentLevel', 1, this.mountedDimmerSwitchLegacy.log);
    this.dimmer?.log.info(`Set dimmer initial onOff to false, currentLevel to 1.`);

    // Set light to off, level to 0 and hue to 0 and saturation to 50% (pink color)
    await this.light?.setAttribute(OnOff.id, 'onOff', false, this.light.log);
    await this.light?.setAttribute(LevelControl.id, 'currentLevel', 200, this.light.log);
    await this.light?.setAttribute(ColorControl.id, 'currentHue', 0, this.light.log);
    await this.light?.setAttribute(ColorControl.id, 'currentSaturation', 128, this.light.log);
    await this.light?.configureColorControlMode(ColorControl.ColorMode.CurrentHueAndCurrentSaturation);
    this.light?.log.info('Set light initial onOff to false, currentLevel to 1, hue to 0 and saturation to 50%.');

    // Set light XY to true, level to 100% and XY to red
    await this.lightXY?.setAttribute(OnOff.id, 'onOff', true, this.lightXY.log);
    await this.lightXY?.setAttribute(LevelControl.id, 'currentLevel', 254, this.lightXY.log);
    await this.lightXY?.setAttribute(ColorControl.id, 'currentX', 0.7006 * 65536, this.lightXY.log);
    await this.lightXY?.setAttribute(ColorControl.id, 'currentY', 0.2993 * 65536, this.lightXY.log);
    await this.lightXY?.configureColorControlMode(ColorControl.ColorMode.CurrentXAndCurrentY);
    this.lightXY?.log.info('Set light XY initial onOff to true, currentLevel to 254, X to 0.7006 and Y to 0.2993.');

    // Set light HS to off, level to 0 and hue to 0 and saturation to 50% (pink color)
    await this.lightHS?.setAttribute(OnOff.id, 'onOff', false, this.lightHS.log);
    await this.lightHS?.setAttribute(LevelControl.id, 'currentLevel', 1, this.lightHS.log);
    await this.lightHS?.setAttribute(ColorControl.id, 'currentHue', 0, this.lightHS.log);
    await this.lightHS?.setAttribute(ColorControl.id, 'currentSaturation', 128, this.lightHS.log);
    await this.lightHS?.configureColorControlMode(ColorControl.ColorMode.CurrentHueAndCurrentSaturation);
    this.lightHS?.log.info('Set light HS initial onOff to false, currentLevel to 1, hue to 0 and saturation to 50%.');

    // Set light CT to true, level to 50% and colorTemperatureMireds to 250
    await this.lightCT?.setAttribute(OnOff.id, 'onOff', true, this.lightCT.log);
    await this.lightCT?.setAttribute(LevelControl.id, 'currentLevel', 128, this.lightCT.log);
    await this.lightCT?.setAttribute(ColorControl.id, 'colorTemperatureMireds', 250, this.lightCT.log);
    await this.lightCT?.configureColorControlMode(ColorControl.ColorMode.ColorTemperatureMireds);
    this.lightCT?.log.info('Set light CT initial onOff to true, currentLevel to 128, colorTemperatureMireds to 250.');

    if (this.config.useInterval) {
      this.addInterval(
        async () => {
          this.intervalLevel += 10;
          if (this.intervalLevel >= 250) {
            this.intervalLevel = 1;
            await this.lightOnOff?.setAttribute(OnOff.id, 'onOff', false, this.lightOnOff.log);
            await this.dimmer?.setAttribute(OnOff.id, 'onOff', false, this.dimmer.log);
            await this.mountedDimmerSwitch?.setAttribute(OnOff.id, 'onOff', false, this.mountedDimmerSwitch.log);
            await this.mountedDimmerSwitchLegacy?.setAttribute(OnOff.id, 'onOff', false, this.mountedDimmerSwitchLegacy.log);
            await this.light?.setAttribute(OnOff.id, 'onOff', false, this.light.log);
            await this.lightXY?.setAttribute(OnOff.id, 'onOff', false, this.lightXY.log);
            await this.lightHS?.setAttribute(OnOff.id, 'onOff', false, this.lightHS.log);
            await this.lightCT?.setAttribute(OnOff.id, 'onOff', false, this.lightCT.log);
            this.log.info('Set lights onOff to false');
          } else {
            await this.lightOnOff?.setAttribute(OnOff.id, 'onOff', true, this.lightOnOff?.log);
            await this.dimmer?.setAttribute(OnOff.id, 'onOff', true, this.dimmer.log);
            await this.mountedDimmerSwitch?.setAttribute(OnOff.id, 'onOff', true, this.mountedDimmerSwitch.log);
            await this.mountedDimmerSwitchLegacy?.setAttribute(OnOff.id, 'onOff', true, this.mountedDimmerSwitchLegacy.log);
            await this.light?.setAttribute(OnOff.id, 'onOff', true, this.light.log);
            await this.lightXY?.setAttribute(OnOff.id, 'onOff', true, this.lightXY.log);
            await this.lightHS?.setAttribute(OnOff.id, 'onOff', true, this.lightHS.log);
            await this.lightCT?.setAttribute(OnOff.id, 'onOff', true, this.lightCT.log);
            this.log.info('Set lights onOff to true');
            await this.dimmer?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.dimmer.log);
            await this.mountedDimmerSwitch?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.mountedDimmerSwitch.log);
            await this.mountedDimmerSwitchLegacy?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.mountedDimmerSwitchLegacy.log);
            await this.light?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.light.log);
            await this.lightXY?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.lightXY.log);
            await this.lightHS?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.lightHS.log);
            await this.lightCT?.setAttribute(LevelControl.id, 'currentLevel', this.intervalLevel, this.lightCT.log);
            this.log.info(`Set lights currentLevel to ${this.intervalLevel}`);
          }
          this.intervalColorTemperature += 50;
          if (this.intervalColorTemperature > 500) {
            this.intervalColorTemperature = 147;
          }
          await this.light?.setAttribute(ColorControl.id, 'colorTemperatureMireds', this.intervalColorTemperature, this.light.log);
          await this.lightHS?.setAttribute(ColorControl.id, 'colorTemperatureMireds', this.intervalColorTemperature, this.lightHS.log);
          await this.lightXY?.setAttribute(ColorControl.id, 'colorTemperatureMireds', this.intervalColorTemperature, this.lightXY.log);
          await this.lightCT?.setAttribute(ColorControl.id, 'colorTemperatureMireds', this.intervalColorTemperature, this.lightCT.log);
          await this.light?.configureColorControlMode(ColorControl.ColorMode.ColorTemperatureMireds);
          await this.lightHS?.configureColorControlMode(ColorControl.ColorMode.ColorTemperatureMireds);
          await this.lightXY?.configureColorControlMode(ColorControl.ColorMode.ColorTemperatureMireds);
          await this.lightCT?.configureColorControlMode(ColorControl.ColorMode.ColorTemperatureMireds);
          this.log.info(`Set lights colorTemperatureMireds to ${this.intervalColorTemperature}`);
        },
        60 * 1000 + 200,
      );
    }

    // Set outlet to off
    this.outlet?.log.info('Set outlet initial onOff to false');
    await this.outlet?.setAttribute(OnOff.id, 'onOff', false, this.outlet.log);

    this.outletEnergy?.log.info('Set outlet initial onOff to false and energy/power to 0');
    await this.outletEnergy?.setAttribute(OnOff.id, 'onOff', false, this.outletEnergy.log);
    await this.outletEnergy?.setAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', { energy: 0 }, this.outletEnergy.log);
    await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'voltage', 220_000, this.outletEnergy.log);
    await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activeCurrent', 0, this.outletEnergy.log);
    await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activePower', 0, this.outletEnergy.log);

    this.outletEnergyApparent?.log.info('Set outlet initial onOff to false and apparent energy/power to 0');
    await this.outletEnergyApparent?.setAttribute(OnOff.id, 'onOff', false, this.outletEnergyApparent.log);
    await this.outletEnergyApparent?.setAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', { energy: 0 }, this.outletEnergyApparent.log);
    await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'voltage', 220_000, this.outletEnergyApparent.log);
    await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentCurrent', 0, this.outletEnergyApparent.log);
    await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentPower', 0, this.outletEnergyApparent.log);

    if (this.config.useInterval) {
      // Toggle outlet onOff every minute
      this.addInterval(
        async () => {
          let state = this.outlet?.getAttribute(OnOff.id, 'onOff', this.outlet.log);
          if (isValidBoolean(state)) {
            this.outlet?.log.info(`Set outlet onOff to ${!state}`);
            await this.outlet?.setAttribute(OnOff.id, 'onOff', !state, this.outlet.log);
          }
          state = this.outletEnergy?.getAttribute(OnOff.id, 'onOff', this.outletEnergy.log);
          if (isValidBoolean(state)) {
            this.outletEnergy?.log.info(`Set outlet onOff to ${!state}`);
            await this.outletEnergy?.setAttribute(OnOff.id, 'onOff', !state, this.outletEnergy.log);
            if (state) {
              await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activeCurrent', 0, this.outletEnergy.log);
              await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activePower', 0, this.outletEnergy.log);
            } else {
              await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activeCurrent', 100_000, this.outletEnergy.log);
              await this.outletEnergy?.setAttribute(ElectricalPowerMeasurement.id, 'activePower', 220_000_000, this.outletEnergy.log);
              const energy = this.outletEnergy?.getAttribute(ElectricalEnergyMeasurement, 'cumulativeEnergyImported', this.outletEnergy.log);
              if (isValidObject(energy, 1)) {
                if (typeof energy.energy === 'bigint') energy.energy += 5000n;
                else energy.energy += 5000;
                await this.outletEnergy?.setAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', energy, this.outletEnergy.log);
              }
              await this.outletEnergy?.setAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', { energy: 0 }, this.outletEnergy.log);
            }
          }
          state = this.outletEnergyApparent?.getAttribute(OnOff.id, 'onOff', this.outletEnergyApparent.log);
          if (isValidBoolean(state)) {
            this.outletEnergyApparent?.log.info(`Set outlet onOff to ${!state}`);
            await this.outletEnergyApparent?.setAttribute(OnOff.id, 'onOff', !state, this.outletEnergyApparent.log);
            if (state) {
              await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentCurrent', 0, this.outletEnergyApparent.log);
              await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentPower', 0, this.outletEnergyApparent.log);
            } else {
              await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentCurrent', 100_000, this.outletEnergyApparent.log);
              await this.outletEnergyApparent?.setAttribute(ElectricalPowerMeasurement.id, 'apparentPower', 220_000_000, this.outletEnergyApparent.log);
              const energy = this.outletEnergyApparent?.getAttribute(ElectricalEnergyMeasurement, 'cumulativeEnergyImported', this.outletEnergyApparent.log);
              if (isValidObject(energy, 1)) {
                if (typeof energy.energy === 'bigint') energy.energy += 5000n;
                else energy.energy += 5000;
                await this.outletEnergyApparent?.setAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', energy, this.outletEnergyApparent.log);
              }
            }
          }
          state = this.smartOutlet?.getChildEndpointById('Socket1')?.getAttribute(OnOff.id, 'onOff', this.smartOutlet.log);
          if (isValidBoolean(state)) {
            this.smartOutlet?.log.info(`Set smart outlets onOff`);
            await this.smartOutlet?.getChildEndpointById('Socket1')?.setAttribute(OnOff.id, 'onOff', !state, this.smartOutlet.log);
            await this.smartOutlet?.getChildEndpointById('Socket2')?.setAttribute(OnOff.id, 'onOff', state, this.smartOutlet.log);
            await this.smartOutlet?.getChildEndpointById('Socket3')?.setAttribute(OnOff.id, 'onOff', !state, this.smartOutlet.log);
            await this.smartOutlet?.getChildEndpointById('Socket4')?.setAttribute(OnOff.id, 'onOff', state, this.smartOutlet.log);
          }
        },
        60 * 1000 + 300,
      );
    }

    // Set cover to target = current position and status to stopped (current position is persisted in the cluster)
    await this.coverLift?.setWindowCoveringTargetAsCurrentAndStopped();
    this.coverLift?.log.info('Set cover initial targetPositionLiftPercent100ths = currentPositionLiftPercent100ths and operationalStatus to Stopped.');
    if (this.config.useInterval) {
      // Increment cover position every minute
      this.addInterval(
        async () => {
          let position = this.coverLift?.getAttribute(WindowCovering.id, 'currentPositionLiftPercent100ths', this.coverLift.log);
          if (isValidNumber(position, 0, 10000)) {
            position = position > 9000 ? 0 : position + 1000;
            await this.coverLift?.setAttribute(WindowCovering.id, 'targetPositionLiftPercent100ths', position, this.coverLift.log);
            await this.coverLift?.setAttribute(WindowCovering.id, 'currentPositionLiftPercent100ths', position, this.coverLift.log);
            await this.coverLift?.setAttribute(
              WindowCovering.id,
              'operationalStatus',
              { global: WindowCovering.MovementStatus.Stopped, lift: WindowCovering.MovementStatus.Stopped, tilt: WindowCovering.MovementStatus.Stopped },
              this.coverLift.log,
            );
            this.coverLift?.log.info(`Set cover current and target positionLiftPercent100ths to ${position} and operationalStatus to Stopped`);
          }
        },
        60 * 1000 + 400,
      );
    }

    // Set lock to Locked
    await this.lock?.setAttribute(DoorLock.id, 'lockState', DoorLock.LockState.Locked, this.lock.log);
    this.lock?.log.info('Set lock initial lockState to Locked');
    if (this.config.useInterval) {
      // Toggle lock every minute
      this.addInterval(
        async () => {
          const status = this.lock?.getAttribute(DoorLock, 'lockState', this.lock.log);
          if (isValidNumber(status, DoorLock.LockState.Locked, DoorLock.LockState.Unlocked)) {
            await this.lock?.setAttribute(DoorLock.id, 'lockState', status === DoorLock.LockState.Locked ? DoorLock.LockState.Unlocked : DoorLock.LockState.Locked, this.lock.log);
            this.lock?.log.info(`Set lock lockState to ${status === DoorLock.LockState.Locked ? 'Locked' : 'Unlocked'}`);
          }
        },
        60 * 1000 + 500,
      );
    }

    // Set schedule lock to Locked
    await this.scheduleLock?.setAttribute(DoorLock.id, 'lockState', DoorLock.LockState.Locked, this.scheduleLock.log);
    this.scheduleLock?.log.info('Set schedule lock initial lockState to Locked');

    // Set rfid lock to Locked
    await this.rfidLock?.setAttribute(DoorLock.id, 'lockState', DoorLock.LockState.Locked, this.rfidLock.log);
    this.rfidLock?.log.info('Set rfid lock initial lockState to Locked');

    // Set local to 16°C
    await this.thermoAuto?.setAttribute(Thermostat.id, 'localTemperature', 16 * 100, this.thermoAuto.log);
    await this.thermoAuto?.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Auto, this.thermoAuto.log);

    if (this.thermoAuto?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
      const runningState = this.thermoAuto?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoAuto.log);
      await this.thermoAuto?.setAttribute(Thermostat.id, 'thermostatRunningState', { ...runningState, heat: true, cool: false }, this.thermoAuto.log);
    }
    if (this.thermoHeat?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
      const runningState = this.thermoHeat?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoHeat.log);
      await this.thermoHeat?.setAttribute(Thermostat.id, 'thermostatRunningState', { ...runningState, heat: true, cool: false }, this.thermoHeat.log);
    }
    if (this.thermoCool?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
      const runningState = this.thermoCool?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoCool.log);
      await this.thermoCool?.setAttribute(Thermostat.id, 'thermostatRunningState', { ...runningState, heat: false, cool: true }, this.thermoCool.log);
    }

    this.thermoAuto?.log.info('Set thermostat initial localTemperature to 16°C, mode Auto and heat runningState to true');
    const temperature = this.thermoAuto?.getChildEndpointById('Temperature');
    await temperature?.setAttribute(TemperatureMeasurement.id, 'measuredValue', 16 * 100, this.thermoAuto?.log);
    const humidity = this.thermoAuto?.getChildEndpointById('Humidity');
    await humidity?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', 50 * 100, this.thermoAuto?.log);
    const flow = this.thermoAuto?.getChildEndpointById('Flow');
    await flow?.setAttribute(FlowMeasurement.id, 'measuredValue', 10, this.thermoAuto?.log);
    this.thermoAuto?.log.info('Set thermostat ext temperature to 16°C, ext humidity to 50% and ext valve flow to 10');

    await this.thermoAutoOccupancy?.setAttribute(Thermostat.id, 'occupancy', { occupied: true }, this.thermoAutoOccupancy.log);
    await this.thermoAutoOccupancy?.setAttribute(Thermostat.id, 'systemMode', Thermostat.SystemMode.Auto, this.thermoAutoOccupancy.log);
    this.thermoAutoOccupancy?.log.info('Set thermostat occupancy to true and mode Auto');

    if (this.config.useInterval) {
      // Increment localTemperature every minute
      this.addInterval(
        async () => {
          let temperature = this.thermoAuto?.getAttribute(Thermostat.id, 'localTemperature', this.thermoAuto.log);
          if (isValidNumber(temperature, 1600, 2400)) {
            temperature = temperature + 100 > 2400 ? 1600 : temperature + 100;
            await this.thermoAuto?.setAttribute(Thermostat.id, 'localTemperature', temperature, this.thermoAuto.log);

            await this.thermoHeat?.setAttribute(Thermostat.id, 'localTemperature', temperature, this.thermoHeat.log);
            const tempIn = this.thermoHeat?.getChildEndpointById('TemperatureIN');
            await tempIn?.setAttribute(TemperatureMeasurement.id, 'measuredValue', temperature - 50, this.thermoHeat?.log);
            const tempOut = this.thermoHeat?.getChildEndpointById('TemperatureOUT');
            await tempOut?.setAttribute(TemperatureMeasurement.id, 'measuredValue', temperature - 400, this.thermoHeat?.log);

            await this.thermoCool?.setAttribute(Thermostat.id, 'localTemperature', temperature, this.thermoCool.log);
            const temp = this.thermoCool?.getChildEndpointById('Temperature');
            await temp?.setAttribute(TemperatureMeasurement.id, 'measuredValue', temperature, this.thermoCool?.log);
            const humidity = this.thermoCool?.getChildEndpointById('Humidity');
            await humidity?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', 50 * 100, this.thermoCool?.log);
            const flow = this.thermoCool?.getChildEndpointById('Flow');
            await flow?.setAttribute(FlowMeasurement.id, 'measuredValue', 10, this.thermoCool?.log);
            this.thermoAuto?.log.info(`Set thermostat localTemperature to ${temperature / 100}°C`);
            this.thermoHeat?.log.info(`Set thermostat localTemperature to ${temperature / 100}°C`);
            this.thermoCool?.log.info(`Set thermostat localTemperature to ${temperature / 100}°C`);
          }

          let temperatureOccupancy = this.thermoAutoOccupancy?.getAttribute(Thermostat.id, 'localTemperature', this.thermoAutoOccupancy.log);
          if (isValidNumber(temperatureOccupancy, 1600, 2400)) {
            // Change temperature between 16°C and 24°C
            temperatureOccupancy = temperatureOccupancy + 100 > 2400 ? 1600 : temperatureOccupancy + 100;
            await this.thermoAutoOccupancy?.setAttribute(Thermostat.id, 'localTemperature', temperatureOccupancy, this.thermoAutoOccupancy.log);
            await this.thermoAutoOccupancy?.setAttribute(Thermostat.id, 'outdoorTemperature', temperatureOccupancy + 100, this.thermoAutoOccupancy.log);
            // Toggle occupancy
            const occupancyValue = this.thermoAutoOccupancy?.getAttribute(Thermostat, 'occupancy', this.thermoAutoOccupancy.log);
            if (isValidObject(occupancyValue, 1)) {
              occupancyValue.occupied = !occupancyValue.occupied;
              await this.thermoAutoOccupancy?.setAttribute(Thermostat.id, 'occupancy', occupancyValue, this.thermoAutoOccupancy.log);
              this.thermoAutoOccupancy?.log.info(`Set thermostat occupancy to ${occupancyValue.occupied}`);
            }
          }

          if (this.thermoAuto?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
            const runningState = this.thermoAuto?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoAuto.log);
            runningState.heat = !runningState?.heat;
            runningState.cool = !runningState?.cool;
            await this.thermoAuto?.setAttribute(Thermostat.id, 'thermostatRunningState', runningState, this.thermoAuto.log);
          }
          if (this.thermoHeat?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
            const runningState = this.thermoHeat?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoHeat.log);
            runningState.heat = !runningState?.heat;
            await this.thermoHeat?.setAttribute(Thermostat.id, 'thermostatRunningState', runningState, this.thermoHeat.log);
          }
          if (this.thermoCool?.hasAttributeServer(Thermostat.id, 'thermostatRunningState')) {
            const runningState = this.thermoCool?.getAttribute(Thermostat.id, 'thermostatRunningState', this.thermoCool.log);
            runningState.cool = !runningState?.cool;
            await this.thermoCool?.setAttribute(Thermostat.id, 'thermostatRunningState', runningState, this.thermoCool.log);
          }
        },
        60 * 1000 + 600,
      );
    }

    // Set airConditioner to on
    await this.airConditioner?.setAttribute(OnOff.id, 'onOff', true, this.airConditioner.log);
    await this.airConditioner?.setAttribute(Thermostat.id, 'localTemperature', 2000, this.airConditioner.log);
    if (this.config.useInterval) {
      // Increment airConditioner localTemperature every minute
      this.addInterval(
        async () => {
          let temperature = this.airConditioner?.getAttribute(Thermostat.id, 'localTemperature', this.airConditioner.log);
          if (isValidNumber(temperature, 1600, 2400)) {
            temperature = temperature + 100 > 2400 ? 1600 : temperature + 100;
            await this.airConditioner?.setAttribute(Thermostat.id, 'localTemperature', temperature, this.airConditioner.log);
            await this.airConditioner?.setAttribute(TemperatureMeasurement.id, 'measuredValue', temperature, this.airConditioner.log);
            await this.airConditioner?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', 50 * 100, this.airConditioner.log);
            this.airConditioner?.log.info(`Set airConditioner localTemperature to ${temperature / 100}°C`);
          }
        },
        60 * 1000 + 550,
      );
    }

    // Set fan to off or auto
    this.fanBase?.log.info('Set fan initial fanMode to Off, percentCurrent and percentSetting to 0');
    await this.fanBase?.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Off, this.fanBase.log);
    await this.fanBase?.setAttribute(FanControl.id, 'percentCurrent', 0, this.fanBase.log);
    await this.fanBase?.setAttribute(FanControl.id, 'percentSetting', 0, this.fanBase.log);
    await this.fanOnHigh?.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Off, this.fanOnHigh.log);
    await this.fanOnHigh?.setAttribute(FanControl.id, 'percentCurrent', 0, this.fanOnHigh.log);
    await this.fanOnHigh?.setAttribute(FanControl.id, 'percentSetting', 0, this.fanOnHigh.log);
    this.fanDefault?.log.info('Set fan initial fanMode to Auto and percentCurrent to 0');
    await this.fanDefault?.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Auto, this.fanDefault.log);
    await this.fanDefault?.setAttribute(FanControl.id, 'percentCurrent', 0, this.fanDefault.log);
    this.fanComplete?.log.info('Set fan initial fanMode to Auto and percentCurrent to 0');
    await this.fanComplete?.setAttribute(FanControl.id, 'fanMode', FanControl.FanMode.Auto, this.fanComplete.log);
    await this.fanComplete?.setAttribute(FanControl.id, 'percentCurrent', 0, this.fanComplete.log);
    if (this.config.useInterval) {
      // Increment fan percentCurrent every minute
      this.addInterval(
        async () => {
          let mode = this.fanDefault?.getAttribute(FanControl, 'fanMode', this.fanDefault.log);
          let current = this.fanDefault?.getAttribute(FanControl, 'percentCurrent', this.fanDefault.log);
          if (isValidNumber(mode, FanControl.FanMode.Off, FanControl.FanMode.Auto) && mode === FanControl.FanMode.Auto && isValidNumber(current, 0, 100)) {
            current = current + 10 >= 100 ? 0 : current + 10;
            await this.fanDefault?.setAttribute(FanControl, 'percentCurrent', current, this.fanDefault.log);
            this.fanDefault?.log.info(`Set fan percentCurrent to ${current}`);
          }
          mode = this.fanComplete?.getAttribute(FanControl, 'fanMode', this.fanComplete.log);
          current = this.fanComplete?.getAttribute(FanControl, 'percentCurrent', this.fanComplete.log);
          if (isValidNumber(mode, FanControl.FanMode.Off, FanControl.FanMode.Auto) && mode === FanControl.FanMode.Auto && isValidNumber(current, 0, 100)) {
            current = current + 10 >= 100 ? 0 : current + 10;
            await this.fanComplete?.setAttribute(FanControl, 'percentCurrent', current, this.fanComplete.log);
            this.fanComplete?.log.info(`Set fan percentCurrent to ${current}`);
          }
        },
        60 * 1000 + 700,
      );
    }

    // Set waterLeak to false
    await this.waterLeak?.setAttribute(BooleanState.id, 'stateValue', false, this.waterLeak.log);
    if (this.config.useInterval) {
      // Toggle waterLeak every minute
      this.addInterval(
        async () => {
          let value = this.waterLeak?.getAttribute(BooleanState.id, 'stateValue', this.waterLeak.log);
          if (isValidBoolean(value)) {
            value = !value;
            await this.waterLeak?.setAttribute(BooleanState.id, 'stateValue', value, this.waterLeak.log);
            this.waterLeak?.log.info(`Set waterLeak stateValue to ${value}`);
          }
        },
        60 * 1000 + 800,
      );
    }

    // Set waterFreeze to false
    await this.waterFreeze?.setAttribute(BooleanState.id, 'stateValue', false, this.waterFreeze.log);
    if (this.config.useInterval) {
      // Toggle waterFreeze every minute
      this.addInterval(
        async () => {
          let value = this.waterFreeze?.getAttribute(BooleanState.id, 'stateValue', this.waterFreeze.log);
          if (isValidBoolean(value)) {
            value = !value;
            await this.waterFreeze?.setAttribute(BooleanState.id, 'stateValue', value, this.waterFreeze.log);
            this.waterFreeze?.log.info(`Set waterFreeze stateValue to ${value}`);
          }
        },
        60 * 1000 + 900,
      );
    }

    // Set rain to false
    await this.rain?.setAttribute(BooleanState.id, 'stateValue', false, this.rain.log);
    if (this.config.useInterval) {
      // Toggle rain every minute
      this.addInterval(
        async () => {
          let value = this.rain?.getAttribute(BooleanState.id, 'stateValue', this.rain.log);
          if (isValidBoolean(value)) {
            value = !value;
            await this.rain?.setAttribute(BooleanState.id, 'stateValue', value, this.rain.log);
            this.rain?.log.info(`Set rain stateValue to ${value}`);
          }
        },
        60 * 1000 + 1000,
      );
    }

    // Set smoke to Normal
    await this.smokeCo?.setAttribute(SmokeCoAlarm.id, 'smokeState', SmokeCoAlarm.AlarmState.Normal, this.smokeCo.log);
    await this.smokeCo?.setAttribute(SmokeCoAlarm.id, 'coState', SmokeCoAlarm.AlarmState.Normal, this.smokeCo.log);
    await this.smokeOnly?.setAttribute(SmokeCoAlarm.id, 'smokeState', SmokeCoAlarm.AlarmState.Normal, this.smokeOnly.log);
    await this.coOnly?.setAttribute(SmokeCoAlarm.id, 'coState', SmokeCoAlarm.AlarmState.Normal, this.coOnly.log);
    if (this.config.useInterval) {
      // Toggle smoke every minute
      this.addInterval(
        async () => {
          let value = this.smokeCo?.getAttribute(SmokeCoAlarm, 'smokeState', this.smokeCo.log);
          if (isValidNumber(value, SmokeCoAlarm.AlarmState.Normal, SmokeCoAlarm.AlarmState.Critical)) {
            value = value === SmokeCoAlarm.AlarmState.Normal ? SmokeCoAlarm.AlarmState.Critical : SmokeCoAlarm.AlarmState.Normal;
            await this.smokeCo?.setAttribute(SmokeCoAlarm, 'smokeState', value, this.smokeCo.log);
            await this.smokeCo?.setAttribute(SmokeCoAlarm, 'coState', value, this.smokeCo.log);
            await this.smokeOnly?.setAttribute(SmokeCoAlarm, 'smokeState', value, this.smokeOnly.log);
            await this.coOnly?.setAttribute(SmokeCoAlarm, 'coState', value, this.coOnly.log);
            this.smokeCo?.log.info(`Set smoke smokeState and coState to ${value}`);
          }
        },
        60 * 1000 + 1100,
      );
    }

    // Set air quality to Normal
    await this.airQuality?.setAttribute(AirQuality, 'airQuality', AirQuality.AirQualityEnum.Good, this.airQuality.log);
    await this.airQuality?.setAttribute(TemperatureMeasurement, 'measuredValue', 2150, this.airQuality.log);
    await this.airQuality?.setAttribute(RelativeHumidityMeasurement.id, 'measuredValue', 5500, this.airQuality.log);
    await this.airQuality?.setAttribute(CarbonMonoxideConcentrationMeasurement.id, 'measuredValue', 10, this.airQuality.log);
    await this.airQuality?.setAttribute(CarbonDioxideConcentrationMeasurement.id, 'measuredValue', 400, this.airQuality.log);
    await this.airQuality?.setAttribute(NitrogenDioxideConcentrationMeasurement.id, 'measuredValue', 1, this.airQuality.log);
    await this.airQuality?.setAttribute(OzoneConcentrationMeasurement.id, 'measuredValue', 1, this.airQuality.log);
    await this.airQuality?.setAttribute(FormaldehydeConcentrationMeasurement.id, 'measuredValue', 1, this.airQuality.log);
    await this.airQuality?.setAttribute(Pm1ConcentrationMeasurement.id, 'measuredValue', 100, this.airQuality.log);
    await this.airQuality?.setAttribute(Pm25ConcentrationMeasurement.id, 'measuredValue', 100, this.airQuality.log);
    await this.airQuality?.setAttribute(Pm10ConcentrationMeasurement.id, 'measuredValue', 100, this.airQuality.log);
    await this.airQuality?.setAttribute(RadonConcentrationMeasurement.id, 'measuredValue', 100, this.airQuality.log);
    await this.airQuality?.setAttribute(TotalVolatileOrganicCompoundsConcentrationMeasurement.id, 'measuredValue', 100, this.airQuality.log);

    if (this.config.useInterval) {
      // Toggle air quality every minute
      this.addInterval(
        async () => {
          let value = this.airQuality?.getAttribute(AirQuality, 'airQuality', this.airQuality?.log);
          if (isValidNumber(value, AirQuality.AirQualityEnum.Good, AirQuality.AirQualityEnum.ExtremelyPoor)) {
            // oxlint-disable-next-line typescript/no-unsafe-enum-assignment
            value = value >= AirQuality.AirQualityEnum.ExtremelyPoor ? AirQuality.AirQualityEnum.Good : value + 1;
            await this.airQuality?.setAttribute(AirQuality, 'airQuality', value, this.airQuality.log);
            this.airQuality?.log.info(`Set air quality to ${value}`);
          }
        },
        60 * 1000 + 1100,
      );
    }

    if (this.config.useInterval) {
      // Trigger the switches every minute
      this.genericSwitchLastEvent = 'Release';
      this.addInterval(
        async () => {
          // console.error('Entering generic switch interval triggered', this.genericSwitchLastEvent);
          if (this.genericSwitchLastEvent === 'Release') {
            this.genericSwitchLastEvent = 'Single';
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch1')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch2')?.triggerSwitchEvent('Double', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch3')?.triggerSwitchEvent('Long', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch4')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch5')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch6')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
          } else if (this.genericSwitchLastEvent === 'Single') {
            this.genericSwitchLastEvent = 'Double';
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch1')?.triggerSwitchEvent('Double', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch2')?.triggerSwitchEvent('Long', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch3')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
          } else if (this.genericSwitchLastEvent === 'Double') {
            this.genericSwitchLastEvent = 'Long';
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch1')?.triggerSwitchEvent('Long', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch2')?.triggerSwitchEvent('Single', this.momentarySwitch?.log);
            await this.momentarySwitch?.getChildEndpointById('Momentaryswitch3')?.triggerSwitchEvent('Double', this.momentarySwitch?.log);
          } else if (this.genericSwitchLastEvent === 'Long') {
            this.genericSwitchLastEvent = 'Press';
            await this.latchingSwitch?.triggerSwitchEvent('Press', this.latchingSwitch?.log);
          } else if (this.genericSwitchLastEvent === 'Press') {
            this.genericSwitchLastEvent = 'Release';
            await this.latchingSwitch?.triggerSwitchEvent('Release', this.latchingSwitch?.log);
          }
          // console.error('Exiting generic switch interval triggered', this.genericSwitchLastEvent);
        },
        60 * 1000 + 1900,
      );
    }

    if (this.config.useInterval) {
      // Simulate EstimatedHeatRequired for Matter attribute reporting; these values are not a thermal calculation.
      const estimatedHeatValues = [2_500_000, 2_000_000, 1_500_000];
      let estimatedHeatIndex = 0;

      // Per Matter 1.6.1 §9.5.7.2, HeatDemand reports the heat sources that are actually heating:
      // - immersionElement1: primary stage, engaged while below target and the mode or boost calls for heating.
      // - immersionElement2: secondary stage, engaged during an active boost while below target (§9.5.8).
      // When the mode is Off and no boost is active, no heat source is reported.
      this.addInterval(async () => {
        if (this.waterHeater?.hasAttributeServer(WaterHeaterManagement.id, 'boostState')) {
          const boostState = this.waterHeater.getAttribute(WaterHeaterManagement.id, 'boostState', this.waterHeater.log);

          if (isValidNumber(boostState, 0, 1)) {
            const boostActive = boostState === (WaterHeaterManagement.BoostState.Active as number);

            const currentMode = this.waterHeater.getAttribute(WaterHeaterMode.id, 'currentMode', this.waterHeater.log);

            const supportedModes = this.waterHeater.getAttribute(WaterHeaterMode.id, 'supportedModes', this.waterHeater.log);

            const offMode = (Array.isArray(supportedModes) ? supportedModes : []).find((mode) =>
              mode.modeTags?.some((tag: { value: number }) => tag.value === (WaterHeaterMode.ModeTag.Off as number)),
            )?.mode;

            const isOff = isValidNumber(currentMode) && isValidNumber(offMode) && currentMode === offMode;

            const localTemperature = this.waterHeater.getAttribute(Thermostat.id, 'localTemperature', this.waterHeater.log);

            const occupiedHeatingSetpoint = this.waterHeater.getAttribute(Thermostat.id, 'occupiedHeatingSetpoint', this.waterHeater.log);

            const belowTarget = isValidNumber(localTemperature) && isValidNumber(occupiedHeatingSetpoint) ? localTemperature < occupiedHeatingSetpoint : true;

            const heating = belowTarget && (boostActive || !isOff);

            const heatDemand = {
              immersionElement1: heating,
              immersionElement2: heating && boostActive,
              heatPump: false,
              boiler: false,
              other: false,
            };

            await this.waterHeater.setAttribute(WaterHeaterManagement.id, 'heatDemand', heatDemand, this.waterHeater.log);

            // Update EstimatedHeatRequired to test Matter attribute reporting.
            if (belowTarget) estimatedHeatIndex = (estimatedHeatIndex + 1) % estimatedHeatValues.length;
            const estimatedHeatRequired = belowTarget ? estimatedHeatValues[estimatedHeatIndex] : 0;

            await this.waterHeater.setAttribute(WaterHeaterManagement.id, 'estimatedHeatRequired', estimatedHeatRequired, this.waterHeater.log);

            const stageInfo = heatDemand.immersionElement2
              ? 'ImmersionElement1 + ImmersionElement2 (boost)'
              : heatDemand.immersionElement1
                ? 'ImmersionElement1 only (normal)'
                : 'none (idle)';

            this.waterHeater.log.info(
              `BoostState: ${boostState}, Mode: ${currentMode}${isOff ? ' (Off)' : ''}, HeatDemand: ${stageInfo}, EstimatedHeatRequired: ${estimatedHeatRequired} mWh`,
            );
          }
        }
      }, 30 * 1000);

      // The vehicle is plugged in at each start.
      await this.startEvseV2xSession();

      // Evse V2X simulation: discharge the vehicle into the home down to 20%, then recharge it up to 80%, 1% (600 Wh) each minute.
      // The step is fixed: the simulation is about ten times faster than 16 A would imply. It follows SupplyState (EnableCharging, EnableDischarging
      // and Disable commands) and discharges only in the V2X mode.
      this.addInterval(async () => {
        if (!this.evseV2x) return;
        const minStateOfCharge = 20;
        const maxStateOfCharge = 80;
        const energyStep = 600_000; // 1% of 60 kWh in mWh
        const evse = this.evseV2x;
        const sensor = evse.getChildEndpointById('ElectricalSensor');
        const supplyState = evse.getAttribute(EnergyEvse.id, 'supplyState', evse.log);
        const stateOfCharge = Number(evse.getAttribute(EnergyEvse.id, 'stateOfCharge', evse.log));
        const limits = this.getEvseV2xCurrentLimits();
        const enabled = supplyState === EnergyEvse.SupplyState.Enabled;
        const canCharge = (enabled || supplyState === EnergyEvse.SupplyState.ChargingEnabled) && limits.charge > 0 && stateOfCharge < maxStateOfCharge;
        const canDischarge =
          (enabled || supplyState === EnergyEvse.SupplyState.DischargingEnabled) &&
          limits.discharge > 0 &&
          stateOfCharge > minStateOfCharge &&
          evse.getAttribute(EnergyEvseMode.id, 'currentMode', evse.log) === 4;
        const previousState = evse.getAttribute(EnergyEvse.id, 'state', evse.log);
        const wasCharging = previousState === EnergyEvse.State.PluggedInCharging;
        const wasDischarging = previousState === EnergyEvse.State.PluggedInDischarging;

        // Keep the current direction until its limit.
        const direction = canCharge && (wasCharging || !canDischarge) ? EvseDirection.Charging : canDischarge ? EvseDirection.Discharging : EvseDirection.Idle;
        const idleState = stateOfCharge < maxStateOfCharge ? EnergyEvse.State.PluggedInDemand : EnergyEvse.State.PluggedInNoDemand;
        const state =
          direction === EvseDirection.Charging ? EnergyEvse.State.PluggedInCharging : direction === EvseDirection.Discharging ? EnergyEvse.State.PluggedInDischarging : idleState;

        // Only the transitions of the simulation: matterbridge triggers the events of the commands, which have already changed the state.
        if (state !== previousState && (wasCharging || wasDischarging)) {
          const limitReached = wasCharging ? stateOfCharge >= maxStateOfCharge : stateOfCharge <= minStateOfCharge;
          await evse.triggerEvent(
            EnergyEvse.id,
            'energyTransferStopped',
            {
              sessionId: evse.getAttribute(EnergyEvse.id, 'sessionId', evse.log),
              state: previousState,
              reason: limitReached ? EnergyEvse.EnergyTransferStoppedReason.EvStopped : EnergyEvse.EnergyTransferStoppedReason.EvseStopped,
              energyTransferred: wasCharging ? this.evseV2xTransferEnergy : 0,
              energyDischarged: wasDischarging ? this.evseV2xTransferEnergy : 0,
            },
            evse.log,
          );
        }
        await evse.setAttribute(EnergyEvse.id, 'state', state, evse.log);
        if (state !== previousState && direction !== EvseDirection.Idle) await this.startEvseV2xTransfer();
        await evse.setAttribute(EnergyEvse.id, 'stateOfCharge', stateOfCharge + direction, evse.log);
        await evse.setAttribute(EnergyEvse.id, 'sessionDuration', Number(evse.getAttribute(EnergyEvse.id, 'sessionDuration', evse.log)) + 60, evse.log);
        await this.updateEvseV2xPower();
        if (direction !== EvseDirection.Idle) {
          const attribute = direction === EvseDirection.Charging ? 'cumulativeEnergyImported' : 'cumulativeEnergyExported';
          const sessionAttribute = direction === EvseDirection.Charging ? 'sessionEnergyCharged' : 'sessionEnergyDischarged';
          await evse.setAttribute(EnergyEvse.id, sessionAttribute, Number(evse.getAttribute(EnergyEvse.id, sessionAttribute, evse.log)) + energyStep, evse.log);
          this.evseV2xTransferEnergy += energyStep;
          const endTimestamp = Math.floor(Date.now() / 1000);
          const energy = Number(sensor?.getAttribute(ElectricalEnergyMeasurement.id, attribute, evse.log)?.energy ?? 0) + energyStep;
          await sensor?.setAttribute(ElectricalEnergyMeasurement.id, attribute, { energy, endTimestamp }, evse.log);
          // Matter 1.6.1 Application Cluster § 2.12.7.1: both measurements are mandatory when imported and exported energy are supported.
          const energyImported = sensor?.getAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyImported', evse.log) ?? { energy: 0, endTimestamp };
          const energyExported = sensor?.getAttribute(ElectricalEnergyMeasurement.id, 'cumulativeEnergyExported', evse.log) ?? { energy: 0, endTimestamp };
          await sensor?.triggerEvent(ElectricalEnergyMeasurement.id, 'cumulativeEnergyMeasured', { energyImported, energyExported }, evse.log);
        }
        evse.log.info(`Set Evse V2X state to ${EnergyEvse.State[state]}, stateOfCharge to ${stateOfCharge + direction}%`);
      }, 60 * 1000);
    }
  }

  /**
   * Get the charging and discharging current limits of the Evse V2X device, capped at the maximum current of the vehicle.
   *
   * @returns {{ charge: number; discharge: number }} The current limits in mA.
   */
  private getEvseV2xCurrentLimits(): { charge: number; discharge: number } {
    const limit = (attribute: string): number => Math.min(EVSE_V2X_MAX_CURRENT, Number(this.evseV2x?.getAttribute(EnergyEvse.id, attribute, this.evseV2x.log)));
    return { charge: limit('maximumChargeCurrent'), discharge: limit('maximumDischargeCurrent') };
  }

  /**
   * Start a new session of the Evse V2X device: the vehicle is plugged in and the session attributes are reset.
   *
   * @returns {Promise<void>} A promise that resolves when the session is started.
   */
  private async startEvseV2xSession(): Promise<void> {
    if (!this.evseV2x) return;
    const evse = this.evseV2x;
    const sessionId = Number(evse.getAttribute(EnergyEvse.id, 'sessionId', evse.log) ?? 0) + 1; // Persistent attribute
    await evse.setAttribute(EnergyEvse.id, 'sessionId', sessionId, evse.log);
    await evse.setAttribute(EnergyEvse.id, 'sessionDuration', 0, evse.log);
    await evse.setAttribute(EnergyEvse.id, 'sessionEnergyCharged', 0, evse.log);
    await evse.setAttribute(EnergyEvse.id, 'sessionEnergyDischarged', 0, evse.log);
    await evse.triggerEvent(EnergyEvse.id, 'evConnected', { sessionId }, evse.log);
    const state = evse.getAttribute(EnergyEvse.id, 'state', evse.log);
    if (state === EnergyEvse.State.PluggedInCharging || state === EnergyEvse.State.PluggedInDischarging) await this.startEvseV2xTransfer();
  }

  /**
   * Trigger the EnergyTransferStarted event of the Evse V2X device and reset the transferred energy.
   *
   * @returns {Promise<void>} A promise that resolves when the event is triggered.
   */
  private async startEvseV2xTransfer(): Promise<void> {
    const evse = this.evseV2x;
    this.evseV2xTransferEnergy = 0;
    await evse?.triggerEvent(
      EnergyEvse.id,
      'energyTransferStarted',
      {
        sessionId: evse.getAttribute(EnergyEvse.id, 'sessionId', evse.log),
        state: evse.getAttribute(EnergyEvse.id, 'state', evse.log),
        maximumCurrent: evse.getAttribute(EnergyEvse.id, 'maximumChargeCurrent', evse.log),
        maximumDischargeCurrent: evse.getAttribute(EnergyEvse.id, 'maximumDischargeCurrent', evse.log),
      },
      evse.log,
    );
  }

  /**
   * Update the current and the power of the Evse V2X electrical sensor from the state and the current limits.
   *
   * @returns {Promise<void>} A promise that resolves when the electrical sensor is updated.
   */
  private async updateEvseV2xPower(): Promise<void> {
    const state = this.evseV2x?.getAttribute(EnergyEvse.id, 'state', this.evseV2x.log);
    const { charge, discharge } = this.getEvseV2xCurrentLimits();
    const current = state === EnergyEvse.State.PluggedInCharging ? charge : state === EnergyEvse.State.PluggedInDischarging ? 0 - discharge : 0;
    if (current === 0) this.evseV2xTransferEnergy = 0; // The transfer has stopped: a command can start the next one
    const sensor = this.evseV2x?.getChildEndpointById('ElectricalSensor');
    await sensor?.setAttribute(ElectricalPowerMeasurement.id, 'activeCurrent', current, this.evseV2x?.log);
    await sensor?.setAttribute(ElectricalPowerMeasurement.id, 'activePower', current * 230, this.evseV2x?.log); // mA * 230 V = mW
  }

  override async onShutdown(reason?: string): Promise<void> {
    this.clearIntervals();
    await super.onShutdown(reason);
    this.log.info(`Shutting down platform ${this.config.name} with reason: ${reason ?? 'no reason provided'}...`);
    if (this.config.unregisterOnShutdown) await this.unregisterAllDevices(500);
  }

  async addDevice<T extends MatterbridgeEndpoint>(device: T): Promise<T | undefined> {
    /* v8 ignore next defensive code, should not happen */
    if (!device.serialNumber || !device.deviceName) return undefined;
    this.setSelectDevice(device.serialNumber, device.deviceName, undefined, 'hub');
    if (this.validateDevice(device.deviceName)) {
      device.softwareVersion = parseVersionString(this.version);
      device.softwareVersionString = this.version === '' ? /* v8 ignore next defensive code */ 'Unknown' : this.version;
      device.hardwareVersion = parseVersionString(this.matterbridge.matterbridgeVersion);
      device.hardwareVersionString = this.matterbridge.matterbridgeVersion;
      device.softwareVersion = isValidNumber(device.softwareVersion, 0, UINT32_MAX) ? device.softwareVersion : /* v8 ignore next defensive code */ undefined;
      device.softwareVersionString = isValidString(device.softwareVersionString, 1) ? device.softwareVersionString.slice(0, 64) : /* v8 ignore next defensive code */ undefined;
      device.hardwareVersion = isValidNumber(device.hardwareVersion, 0, UINT16_MAX) ? device.hardwareVersion : /* v8 ignore next defensive code */ undefined;
      device.hardwareVersionString = isValidString(device.hardwareVersionString, 1) ? device.hardwareVersionString.slice(0, 64) : /* v8 ignore next defensive code */ undefined;
      const options = device.getClusterServerOptions(BridgedDeviceBasicInformation.id);
      if (options) {
        /* v8 ignore next defensive code */
        options.softwareVersion = device.softwareVersion ?? 1;
        /* v8 ignore next defensive code */
        options.softwareVersionString = device.softwareVersionString ?? '1.0.0';
        /* v8 ignore next defensive code */
        options.hardwareVersion = device.hardwareVersion ?? 1;
        /* v8 ignore next defensive code */
        options.hardwareVersionString = device.hardwareVersionString ?? '1.0.0';
      }
      await this.registerDevice(device);
      return device;
    } else {
      return undefined;
    }
  }
}
