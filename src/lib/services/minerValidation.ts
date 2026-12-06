import { MinerSettingsError, normalizeMinerSettings } from "../../../scripts/minerSettings.mjs";
import { validQrlWallet } from "../../../scripts/qrlMinerContract.mjs";

export function validatedMinerSettings(value: unknown) {
  const config = normalizeMinerSettings(value);
  if (config.wallet && !validQrlWallet(config.wallet)) throw new MinerSettingsError("Địa chỉ ví QRL sai checksum. Kiểm tra lại địa chỉ nhận thưởng.");
  return config;
}
