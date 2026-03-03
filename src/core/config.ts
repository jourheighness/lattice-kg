import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Preset } from './presets.js';

export interface LatticeConfig {
  version: number;
  preset: string;
  directories: string[];
  patterns: string[];
  parserMap: Record<string, string>;
  nodeTypes: string[];
  edgeTypes: string[];
  features: {
    autoDetectConcepts: boolean;
    hypothesisTracking: boolean;
    fileWatching: boolean;
  };
}

export function getProjectRoot(): string {
  return process.env.LATTICE_ROOT || process.cwd();
}

export function getConfigDir(): string {
  return join(getProjectRoot(), '.lattice');
}

export function getDbPath(): string {
  return join(getConfigDir(), 'lattice.db');
}

export function getConfigPath(): string {
  return join(getConfigDir(), 'config.json');
}

export function configExists(): boolean {
  return existsSync(getConfigPath());
}

export function readConfig(): LatticeConfig {
  const raw = readFileSync(getConfigPath(), 'utf-8');
  return JSON.parse(raw);
}

export function writeConfig(config: LatticeConfig): void {
  const dir = getConfigDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(getConfigPath(), JSON.stringify(config, null, 2) + '\n');
}

export function configFromPreset(preset: Preset, directories: string[]): LatticeConfig {
  return {
    version: 1,
    preset: preset.name.toLowerCase(),
    directories,
    patterns: preset.filePatterns,
    parserMap: preset.parserMap,
    nodeTypes: preset.nodeTypes,
    edgeTypes: preset.edgeTypes,
    features: preset.features,
  };
}
