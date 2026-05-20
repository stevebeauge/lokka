import { useIdentityPlugin } from "@azure/identity";
import { logger } from "./logger.js";

export interface IdentityPluginLoadOptions {
  cache: boolean;
  broker: boolean;
}

export interface IdentityPluginLoadResult {
  cacheLoaded: boolean;
  brokerLoaded: boolean;
}

let cacheRegistered = false;
let brokerRegistered = false;

function isModuleNotFound(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND";
}

export async function loadIdentityPlugins(
  opts: IdentityPluginLoadOptions
): Promise<IdentityPluginLoadResult> {
  let cacheLoaded = cacheRegistered;
  let brokerLoaded = brokerRegistered;

  if (opts.cache && !cacheRegistered) {
    try {
      const mod = await import("@azure/identity-cache-persistence");
      useIdentityPlugin(mod.cachePersistencePlugin);
      cacheRegistered = true;
      cacheLoaded = true;
      logger.info("Token cache persistence plugin registered");
    } catch (error) {
      if (isModuleNotFound(error)) {
        logger.info(
          "WARN: USE_TOKEN_CACHE=true but @azure/identity-cache-persistence is not installed (optionalDependency failed). Falling back to in-memory cache."
        );
      } else {
        logger.error("Failed to load @azure/identity-cache-persistence", error);
      }
    }
  }

  if (opts.broker && !brokerRegistered) {
    try {
      const mod = await import("@azure/identity-broker");
      useIdentityPlugin(mod.nativeBrokerPlugin);
      brokerRegistered = true;
      brokerLoaded = true;
      logger.info("Native broker (WAM) plugin registered");
    } catch (error) {
      if (isModuleNotFound(error)) {
        logger.info(
          "WARN: USE_BROKER=true but @azure/identity-broker is not installed (optionalDependency failed). Falling back to browser flow."
        );
      } else {
        logger.error("Failed to load @azure/identity-broker", error);
      }
    }
  }

  return { cacheLoaded, brokerLoaded };
}
